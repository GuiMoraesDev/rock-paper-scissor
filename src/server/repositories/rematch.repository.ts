import type { Game } from "@/@types/game.types";
import { trackAction } from "@/lib/monitoring";
import {
  deleteGame,
  generateGameId,
  getGameById,
  hasGame,
  setGame,
} from "@/server/services/game.service";
import {
  createPlayerToken,
  deleteTokensByGame,
  findTokenByGameAndPlayer,
  setPlayerToken,
} from "@/server/services/playerToken.service";
import {
  moveConnectionsToGame,
  sendToPlayer,
} from "@/server/services/sse-connections.service";
import { ApiError } from "@/server/utils/errors";
import { sanitizeGame } from "@/server/utils/sanitize-game";

type ExecuteRematchParams = { oldGame: Game; oldGameId: string };

type TokenMapping = { oldToken: string; newToken: string };

const executeRematch = ({ oldGame, oldGameId }: ExecuteRematchParams): void => {
  const isAIGame = oldGame.aiDifficulty !== undefined;
  const newGameId = generateGameId({ isUnique: (id) => !hasGame(id) });

  const newGame: Game = {
    id: newGameId,
    rounds: oldGame.rounds,
    currentRound: 1,
    players: oldGame.players.map((p) => ({
      id: p.id === "ai-bot" ? "ai-bot" : "",
      name: p.name,
      ready: p.id === "ai-bot",
      move: null,
      score: 0,
    })),
    roundResults: [],
    status: "waiting",
    ...(isAIGame && {
      aiDifficulty: oldGame.aiDifficulty,
      aiMoveHistory: oldGame.aiMoveHistory ?? [],
    }),
  };

  setGame({ game: newGame });

  const tokenMapping: TokenMapping[] = [];

  for (let i = 0; i < oldGame.players.length; i++) {
    if (oldGame.players[i].id === "ai-bot") continue;

    const oldToken = findTokenByGameAndPlayer({
      gameId: oldGameId,
      playerIndex: i,
    });
    if (!oldToken) continue;

    const newToken = createPlayerToken({ gameId: newGameId, playerIndex: i });
    newGame.players[i].id = newToken;

    setPlayerToken({
      token: newToken,
      meta: {
        gameId: newGameId,
        playerIndex: i,
        role: i === 0 ? "OWNER" : "GUEST",
      },
    });

    tokenMapping.push({ oldToken, newToken });
  }

  moveConnectionsToGame({ oldGameId, newGameId });

  const sanitizedGame = sanitizeGame({ game: newGame });
  for (const { oldToken, newToken } of tokenMapping) {
    sendToPlayer({
      gameId: newGameId,
      token: oldToken,
      event: "rematch-game-created",
      data: { gameId: newGameId, game: sanitizedGame, playerToken: newToken },
    });
  }

  deleteTokensByGame(oldGameId);
  deleteGame(oldGameId);
};

type RequestRematchParams = { gameId: string; playerIndex: number };

type RequestRematchResult =
  | { isAI: true }
  | { isAI: false; opponentToken: string | undefined; playerName: string };

export const requestRematch = ({
  gameId,
  playerIndex,
}: RequestRematchParams): RequestRematchResult => {
  const game = getGameById({ id: gameId });
  if (!game) throw new ApiError("Game not found", 404);
  if (game.status !== "finished")
    throw new ApiError("Game is not finished", 409);

  if (game.aiDifficulty !== undefined) {
    executeRematch({ oldGame: game, oldGameId: gameId });
    trackAction({ action: "rematch_requested", attributes: { gameId } });
    return { isAI: true };
  }

  game.rematchRequestedBy = playerIndex;
  trackAction({ action: "rematch_requested", attributes: { gameId } });

  const opponentToken = findTokenByGameAndPlayer({
    gameId,
    playerIndex: 1 - playerIndex,
  });

  return {
    isAI: false,
    opponentToken,
    playerName: game.players[playerIndex]?.name ?? "Unknown",
  };
};

type AcceptRematchParams = { gameId: string };

export const acceptRematch = ({ gameId }: AcceptRematchParams): void => {
  const game = getGameById({ id: gameId });
  if (!game) throw new ApiError("Game not found", 404);
  if (game.rematchRequestedBy === undefined)
    throw new ApiError("No rematch request pending", 409);

  executeRematch({ oldGame: game, oldGameId: gameId });
  trackAction({ action: "rematch_accepted", attributes: { gameId } });
};

type DenyRematchParams = { gameId: string; playerIndex: number };

type DenyRematchResult = {
  requesterToken: string | undefined;
  denyingPlayerName: string;
};

export const denyRematch = ({
  gameId,
  playerIndex,
}: DenyRematchParams): DenyRematchResult => {
  const game = getGameById({ id: gameId });
  if (!game) throw new ApiError("Game not found", 404);
  if (game.rematchRequestedBy === undefined)
    throw new ApiError("No rematch request pending", 409);

  const requesterToken = findTokenByGameAndPlayer({
    gameId,
    playerIndex: game.rematchRequestedBy,
  });

  game.rematchRequestedBy = undefined;
  trackAction({ action: "rematch_denied", attributes: { gameId } });

  return {
    requesterToken,
    denyingPlayerName: game.players[playerIndex]?.name ?? "Opponent",
  };
};
