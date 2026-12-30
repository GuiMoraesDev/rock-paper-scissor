"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { GameState, Move, RoundResult } from "@/@types/game.types";
import { toast } from "@/components/atoms/Toaster";
import { TICK_PICK } from "@/constants/tick-pick.constants";
import {
  clearPlayerToken,
  getAIMoveHistory,
  getPlayerToken,
  setPlayerToken,
} from "@/lib/player-session";
import { isAIGame } from "@/utils/is-ai-game";
import { type PlayerReactions, useReactions } from "../hooks/useReactions";
import { useGameNotFound } from "./GameNotFoundProvider";

const STORAGE_KEY = "rps-ai-move-history";

const REMATCH_DENIED_TOAST_DURATION = 4000;
const KICKED_TOAST_DURATION = 3000;

export type GameError =
  | { type: "player-disconnected"; playerName: string }
  | { type: "connection-lost" }
  | null;

const connectToGame = ({
  gameId,
  token,
}: {
  gameId: string;
  token: string;
}): EventSource => {
  const url = `/api/${gameId}/events?token=${encodeURIComponent(token)}`;
  return new EventSource(url);
};

const appendAIMoveHistory = ({ move }: { move: Move }): void => {
  try {
    const history = getAIMoveHistory();
    history.push(move);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // sessionStorage unavailable (SSR, private browsing)
  }
};

type RematchState = "idle" | "requested" | "received";

type GameSSEContextValue = {
  game: GameState | null;
  roundEndsAt?: number;
  playerIndex: number;
  error: GameError;
  isReconnecting: boolean;
  reconnectingPlayerName: string | null;
  lastRoundResult: RoundResult | null;
  fightStartedAt: number | null;
  rematchState: RematchState;
  rematchRequesterName: string;
  reactions: PlayerReactions;
  markRematchSent: () => void;
  markRematchCancelled: () => void;
};

const GameSSEContext = createContext<GameSSEContextValue | null>(null);

export const useGameSSE = () => {
  const context = useContext(GameSSEContext);
  if (!context) {
    throw new Error("useGameSSE must be used within a GameSSEProvider");
  }
  return context;
};

type GameSSEProviderProps = {
  gameId: string;
  children: ReactNode;
};

export const GameSSEProvider = ({ gameId, children }: GameSSEProviderProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const { setGameNotFound } = useGameNotFound();
  const { reactions, showReaction } = useReactions();

  const [game, setGame] = useState<GameState | null>(null);
  const [roundEndsAt, setRoundEndsAt] = useState<number>();
  const [playerIndex, setPlayerIndex] = useState<number>(-1);
  const [error, setError] = useState<GameError>(null);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [reconnectingPlayerName, setReconnectingPlayerName] = useState<
    string | null
  >(null);
  const [lastRoundResult, setLastRoundResult] = useState<RoundResult | null>(
    null,
  );
  const [fightStartedAt, setFightStartedAt] = useState<number | null>(null);
  const [rematchState, setRematchState] = useState<RematchState>("idle");
  const [rematchRequesterName, setRematchRequesterName] = useState("");

  const pathnameRef = useRef(pathname);
  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const receiveGame = useCallback(
    ({ gameState }: { gameState: GameState }): void => {
      const { roundTimeLeftMs } = gameState;

      setGame(gameState);
      setRoundEndsAt(
        roundTimeLeftMs === undefined
          ? undefined
          : performance.now() + roundTimeLeftMs,
      );
    },
    [],
  );

  const resolveRoute = useCallback(
    ({ status }: { status: GameState["status"] }): string | null => {
      if (status === "waiting" || status === "ready") return `/${gameId}/lobby`;
      if (status === "playing" || status === "round-result")
        return `/${gameId}/game`;
      if (status === "finished") return `/${gameId}/results`;
      return null;
    },
    [gameId],
  );

  useEffect(() => {
    const token = getPlayerToken();
    if (!token) {
      type CheckGameResponse = { exists: boolean };
      fetch(`/api/${gameId}/check`)
        .then((res) => res.json() as Promise<CheckGameResponse>)
        .then(({ exists }) => {
          if (exists) {
            router.push(`/join?code=${gameId}`);
          } else {
            setGameNotFound(true);
          }
        })
        .catch(() => {
          router.push(`/join?code=${gameId}`);
        });
      return;
    }

    const eventSource = connectToGame({ gameId, token });
    let latestVersion = 0;

    const isOutdated = ({ gameState }: { gameState: GameState }): boolean => {
      if (gameState.version < latestVersion) return true;

      latestVersion = gameState.version;
      return false;
    };

    eventSource.addEventListener("game-state", (e) => {
      const {
        game: gameState,
        playerIndex: pIdx,
        reconnectingPlayerName: awayPlayerName,
      } = JSON.parse(e.data);

      if (!gameState || pIdx < 0) {
        setGameNotFound(true);
        return;
      }
      if (isOutdated({ gameState })) return;

      receiveGame({ gameState });
      setPlayerIndex(pIdx);
      setLastRoundResult(gameState.roundResults.at(-1) ?? null);
      setReconnectingPlayerName(awayPlayerName);

      const target = resolveRoute({ status: gameState.status });

      if (target && target !== pathnameRef.current) {
        router.push(target);
      }
    });

    eventSource.addEventListener("game-updated", (e) => {
      const { game: gameState } = JSON.parse(e.data);
      if (isOutdated({ gameState })) return;

      receiveGame({ gameState });
      if (gameState.players.length < 2) setReconnectingPlayerName(null);

      const target = resolveRoute({ status: gameState.status });

      if (target && target !== pathnameRef.current) {
        router.push(target);
      }
    });

    eventSource.addEventListener("round-result", (e) => {
      const { game: gameState, roundResult } = JSON.parse(e.data);
      if (isOutdated({ gameState })) return;

      receiveGame({ gameState });
      setLastRoundResult(roundResult);
      const isPickedByTick = roundResult.pickedByTick?.some(Boolean);
      setFightStartedAt(
        performance.now() + (isPickedByTick ? TICK_PICK.endAt : 0),
      );

      if (isAIGame({ game: gameState })) {
        appendAIMoveHistory({ move: roundResult.moves[0] });
      }
    });

    eventSource.addEventListener("game-finished", (e) => {
      const { game: gameState } = JSON.parse(e.data);

      if (gameState) receiveGame({ gameState });
      setReconnectingPlayerName(null);

      if (pathnameRef.current !== `/${gameId}/results`) {
        router.push(`/${gameId}/results`);
      }
    });

    eventSource.addEventListener("player-kicked", (e) => {
      const { message } = JSON.parse(e.data);
      clearPlayerToken();
      toast.error(message, { duration: KICKED_TOAST_DURATION });
      setTimeout(() => router.push("/"), KICKED_TOAST_DURATION);
    });

    eventSource.addEventListener("reaction", (e) => {
      showReaction(JSON.parse(e.data));
    });

    eventSource.addEventListener("rematch-requested", (e) => {
      const { playerName } = JSON.parse(e.data);

      setRematchState("received");
      setRematchRequesterName(playerName);
    });

    eventSource.addEventListener("rematch-denied", (e) => {
      const { playerName } = JSON.parse(e.data);

      setRematchState("idle");
      toast.info(`${playerName} declined the rematch.`, {
        duration: REMATCH_DENIED_TOAST_DURATION,
      });
      setTimeout(() => router.push("/"), REMATCH_DENIED_TOAST_DURATION);
    });

    eventSource.addEventListener("rematch-game-created", (e) => {
      const { gameId: newGameId, playerToken: newToken } = JSON.parse(e.data);

      if (newToken) {
        setPlayerToken(newToken, newGameId);
      }

      setRematchState("idle");

      router.push(`/${newGameId}/lobby`);
    });

    eventSource.addEventListener("error-msg", (e) => {
      const { message } = JSON.parse(e.data);

      toast.error(message);
    });

    eventSource.addEventListener("player-reconnecting", (e) => {
      setReconnectingPlayerName(JSON.parse(e.data).playerName);
    });

    eventSource.addEventListener("player-reconnected", () => {
      setReconnectingPlayerName(null);
      setError(null);
    });

    eventSource.addEventListener("player-disconnected", (e) => {
      const { playerName } = JSON.parse(e.data);

      setReconnectingPlayerName(null);
      setError({ type: "player-disconnected", playerName });
    });

    eventSource.onopen = () => setIsReconnecting(false);

    eventSource.onerror = () => {
      setIsReconnecting(eventSource.readyState === EventSource.CONNECTING);
      if (eventSource.readyState === EventSource.CLOSED) {
        setError({ type: "connection-lost" });
      }
    };

    return () => {
      eventSource.close();
    };
  }, [
    gameId,
    router,
    setGameNotFound,
    resolveRoute,
    receiveGame,
    showReaction,
  ]);

  const markRematchSent = useCallback(() => {
    setRematchState("requested");
  }, []);

  const markRematchCancelled = useCallback(() => {
    setRematchState("idle");
  }, []);

  return (
    <GameSSEContext.Provider
      value={{
        game,
        roundEndsAt,
        playerIndex,
        error,
        isReconnecting,
        reconnectingPlayerName,
        lastRoundResult,
        fightStartedAt,
        rematchState,
        rematchRequesterName,
        reactions,
        markRematchSent,
        markRematchCancelled,
      }}
    >
      {children}
    </GameSSEContext.Provider>
  );
};
