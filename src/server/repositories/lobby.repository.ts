import type { AIDifficulty, Game, GameState, Move } from "@/@types/game.types";
import { log, trackAction } from "@/lib/monitoring";
import {
  deleteGame,
  getGameById,
  updateGame,
} from "@/server/services/game.service";
import {
  deletePlayerToken,
  deleteTokensByGame,
  findTokenByGameAndPlayer,
} from "@/server/services/playerToken.service";
import {
  broadcastToGame,
  removeConnection,
  removeGameConnections,
  sendToPlayer,
} from "@/server/services/sse-connections.service";
import { ApiError } from "@/server/utils/errors";
import { generateAIMove } from "@/server/utils/generate-ai-move";
import { pickAICardBack } from "@/server/utils/pick-ai-card-back";
import { sanitizeGame } from "@/server/utils/sanitize-game";
import { startRoundTimer } from "@/server/utils/start-round-timer";

const AI_DIFFICULTIES: AIDifficulty[] = ["easy", "normal", "hard"];

type BuildAIMoveHistoryParams = { game: Game };

const buildAIMoveHistory = ({ game }: BuildAIMoveHistoryParams): Move[] => {
  const current = game.roundResults.map((r) => r.moves[0]);
  const past = game.aiMoveHistory ?? [];
  return game.aiDifficulty === "normal" ? current : [...past, ...current];
};

type MarkPlayerReadyParams = { gameId: string; playerIndex: number };

type MarkPlayerReadyResult = { game: GameState };

type ApplyPlayerReadyParams = { game: Game; playerIndex: number };

const applyPlayerReady = ({
  game,
  playerIndex,
}: ApplyPlayerReadyParams): boolean => {
  if (game.status !== "waiting" && game.status !== "ready")
    throw new ApiError("Game already started", 409);

  game.players[playerIndex].ready = true;

  const allReady =
    game.players.length === 2 && game.players.every((p) => p.ready);

  if (allReady) {
    game.status = "playing";
    game.currentRound = 1;
    startRoundTimer({ game });
    for (const player of game.players) {
      player.move = null;
    }

    if (game.aiDifficulty) {
      const history = buildAIMoveHistory({ game });
      game.players[1].move = generateAIMove({
        difficulty: game.aiDifficulty,
        moveHistory: history,
        roundResults: game.roundResults,
      });
    }
  }

  return allReady;
};

export const markPlayerReady = async ({
  gameId,
  playerIndex,
}: MarkPlayerReadyParams): Promise<MarkPlayerReadyResult> => {
  const result = await updateGame({
    gameId,
    mutate: (draft) => ({
      allReady: applyPlayerReady({ game: draft, playerIndex }),
      game: draft,
    }),
  });
  if (!result) throw new ApiError("Game not found", 404);

  const { allReady, game } = result;
  trackAction({ action: "player_ready", attributes: { gameId, playerIndex } });
  if (allReady) {
    trackAction({
      action: "game_started",
      attributes: { gameId, gameType: game.aiDifficulty ? "ai" : "human" },
    });
  }

  return { game: sanitizeGame({ game }) };
};

type AddAIPlayerParams = { gameId: string; difficulty: AIDifficulty };

type AddAIPlayerResult = { game: GameState };

export const addAIPlayer = async ({
  gameId,
  difficulty,
}: AddAIPlayerParams): Promise<AddAIPlayerResult> => {
  if (!AI_DIFFICULTIES.includes(difficulty))
    throw new ApiError("Invalid difficulty", 400);

  const game = await updateGame({
    gameId,
    mutate: (draft) => {
      if (draft.players.length >= 2) throw new ApiError("Game is full", 409);
      if (draft.status !== "waiting")
        throw new ApiError("Game already started", 409);

      draft.players.push({
        id: "ai-bot",
        name: `AI (${difficulty})`,
        cardBack: pickAICardBack({
          ownerCardBack: draft.players[0].cardBack,
        }),
        ready: true,
        move: null,
        score: 0,
      });
      draft.aiDifficulty = difficulty;
      draft.aiMoveHistory = [];
      return draft;
    },
  });
  if (!game) throw new ApiError("Game not found", 404);

  log.info({ message: "AI player added", context: { gameId, difficulty } });
  trackAction({
    action: "ai_player_added",
    attributes: { gameId, difficulty },
  });

  return { game: sanitizeGame({ game }) };
};

type KickPlayerParams = { gameId: string };

type KickPlayerResult = { game: GameState };

export const kickPlayer = async ({
  gameId,
}: KickPlayerParams): Promise<KickPlayerResult> => {
  const kickedToken = await findTokenByGameAndPlayer({
    gameId,
    playerIndex: 1,
  });

  const game = await updateGame({
    gameId,
    mutate: (draft) => {
      if (draft.players.length < 2)
        throw new ApiError("No player to kick", 409);
      if (draft.status !== "waiting")
        throw new ApiError("Cannot kick during active game", 409);

      draft.players.splice(1, 1);
      draft.aiDifficulty = undefined;
      draft.aiMoveHistory = undefined;
      return draft;
    },
  });
  if (!game) throw new ApiError("No player to kick", 409);
  trackAction({ action: "player_kicked", attributes: { gameId } });

  if (kickedToken) {
    sendToPlayer({
      gameId,
      token: kickedToken,
      event: "player-kicked",
      data: { message: "You have been kicked from the game." },
    });
    removeConnection({ gameId, token: kickedToken });
    await deletePlayerToken({ token: kickedToken, gameId });
  }

  return { game: sanitizeGame({ game }) };
};

type LeaveGameParams = {
  gameId: string;
  playerIndex: number;
  token: string;
  role: "OWNER" | "GUEST";
};

type LeaveGameResult =
  | { destroyed: true }
  | { destroyed: false; game: GameState };

export const leaveGame = async ({
  gameId,
  playerIndex,
  token,
  role,
}: LeaveGameParams): Promise<LeaveGameResult> => {
  if (role === "OWNER") {
    const game = await getGameById({ id: gameId });
    if (!game) throw new ApiError("Game not found", 404);

    const playerName = game.players[playerIndex]?.name ?? "Unknown player";
    broadcastToGame({
      gameId,
      event: "player-disconnected",
      data: { playerName },
    });
    await deleteTokensByGame({ gameId });
    await deleteGame({ gameId });
    removeGameConnections(gameId);
    trackAction({ action: "player_left", attributes: { gameId, role } });
    return { destroyed: true };
  }

  const game = await updateGame({
    gameId,
    mutate: (draft) => {
      draft.players.splice(playerIndex, 1);
      draft.status = "waiting";
      return draft;
    },
  });
  if (!game) throw new ApiError("Game not found", 404);

  await deletePlayerToken({ token, gameId });
  removeConnection({ gameId, token });
  trackAction({ action: "player_left", attributes: { gameId, role } });

  return { destroyed: false, game: sanitizeGame({ game }) };
};
