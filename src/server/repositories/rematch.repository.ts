import type { Game } from "@/@types/game.types";
import { trackAction } from "@/lib/monitoring";
import {
  deleteGame,
  generateGameId,
  getGameById,
  hasGame,
  setGame,
  updateGame,
} from "@/server/services/game.service";
import { isPlayerOnline } from "@/server/services/player-presence.service";
import {
  createPlayerToken,
  deleteTokensByGame,
  findTokenByGameAndPlayer,
  setPlayerToken,
} from "@/server/services/playerToken.service";
import {
  dropConnections,
  sendToPlayer,
} from "@/server/services/sse-connections.service";
import { ApiError } from "@/server/utils/errors";
import { sanitizeGame } from "@/server/utils/sanitize-game";

type ExecuteRematchParams = { oldGame: Game; oldGameId: string };

type TokenMapping = { oldToken: string; newToken: string };

const executeRematch = async ({
  oldGame,
  oldGameId,
}: ExecuteRematchParams): Promise<void> => {
  const isAIGame = oldGame.aiDifficulty !== undefined;
  const newGameId = await generateGameId({
    isUnique: async (id) => !(await hasGame({ gameId: id })),
  });

  const newGame: Game = {
    id: newGameId,
    version: 1,
    rounds: oldGame.rounds,
    hasTimer: oldGame.hasTimer,
    currentRound: 1,
    players: oldGame.players.map((p) => ({
      id: p.id === "ai-bot" ? "ai-bot" : "",
      name: p.name,
      cardBack: p.cardBack,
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

  const tokenMapping: TokenMapping[] = [];

  for (let i = 0; i < oldGame.players.length; i++) {
    if (oldGame.players[i].id === "ai-bot") continue;

    const oldToken = await findTokenByGameAndPlayer({
      gameId: oldGameId,
      playerIndex: i,
    });
    if (!oldToken) continue;

    const newToken = createPlayerToken({ gameId: newGameId, playerIndex: i });
    newGame.players[i].id = newToken;

    await setPlayerToken({
      token: newToken,
      meta: {
        gameId: newGameId,
        playerIndex: i,
        role: i === 0 ? "OWNER" : "GUEST",
      },
    });

    tokenMapping.push({ oldToken, newToken });
  }

  await setGame({ game: newGame });
  await deleteTokensByGame({ gameId: oldGameId });
  await deleteGame({ gameId: oldGameId });

  const sanitizedGame = sanitizeGame({ game: newGame });
  for (const { oldToken, newToken } of tokenMapping) {
    await sendToPlayer({
      gameId: oldGameId,
      token: oldToken,
      event: "rematch-game-created",
      data: { gameId: newGameId, game: sanitizedGame, playerToken: newToken },
    });
  }

  await dropConnections({ gameId: oldGameId });
};

type EnsurePlayerConnectedParams = { game: Game; playerIndex: number };

const ensurePlayerConnected = async ({
  game,
  playerIndex,
}: EnsurePlayerConnectedParams): Promise<void> => {
  const { id: token, name } = game.players[playerIndex];
  if (!(await isPlayerOnline({ token })))
    throw new ApiError(`${name} is not connected`, 409);
};

type RequestRematchParams = { gameId: string; playerIndex: number };

type RequestRematchResult =
  | { isAI: true }
  | { isAI: false; opponentToken: string | undefined; playerName: string };

export const requestRematch = async ({
  gameId,
  playerIndex,
}: RequestRematchParams): Promise<RequestRematchResult> => {
  const game = await getGameById({ id: gameId });
  if (!game) throw new ApiError("Game not found", 404);
  if (game.status !== "finished")
    throw new ApiError("Game is not finished", 409);

  if (game.aiDifficulty !== undefined) {
    await executeRematch({ oldGame: game, oldGameId: gameId });
    trackAction({ action: "rematch_requested", attributes: { gameId } });
    return { isAI: true };
  }

  await ensurePlayerConnected({ game, playerIndex: 1 - playerIndex });

  await updateGame({
    gameId,
    mutate: (draft) => {
      draft.rematchRequestedBy = playerIndex;
    },
  });
  trackAction({ action: "rematch_requested", attributes: { gameId } });

  const opponentToken = await findTokenByGameAndPlayer({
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

export const acceptRematch = async ({
  gameId,
}: AcceptRematchParams): Promise<void> => {
  const game = await getGameById({ id: gameId });
  if (!game) throw new ApiError("Game not found", 404);
  if (game.rematchRequestedBy === undefined)
    throw new ApiError("No rematch request pending", 409);

  await ensurePlayerConnected({ game, playerIndex: game.rematchRequestedBy });
  await executeRematch({ oldGame: game, oldGameId: gameId });
  trackAction({ action: "rematch_accepted", attributes: { gameId } });
};

type DenyRematchParams = { gameId: string; playerIndex: number };

type DenyRematchResult = {
  requesterToken: string | undefined;
  denyingPlayerName: string;
};

export const denyRematch = async ({
  gameId,
  playerIndex,
}: DenyRematchParams): Promise<DenyRematchResult> => {
  const denied = await updateGame({
    gameId,
    mutate: (draft) => {
      const requestedBy = draft.rematchRequestedBy;
      if (requestedBy === undefined)
        throw new ApiError("No rematch request pending", 409);

      draft.rematchRequestedBy = undefined;
      return { game: draft, requestedBy };
    },
  });
  if (!denied) throw new ApiError("Game not found", 404);

  const { game, requestedBy } = denied;
  const requesterToken = await findTokenByGameAndPlayer({
    gameId,
    playerIndex: requestedBy,
  });
  trackAction({ action: "rematch_denied", attributes: { gameId } });

  return {
    requesterToken,
    denyingPlayerName: game.players[playerIndex]?.name ?? "Opponent",
  };
};
