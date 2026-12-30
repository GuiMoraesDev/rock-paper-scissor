import { log, trackAction } from "@/lib/monitoring";
import type { JoinGameSchemaProps } from "@/schemas/joinGame/schema";
import { ApiError } from "@/server/utils/errors";
import { sanitizeGame } from "@/server/utils/sanitize-game";
import { updateGame } from "../services/game.service";
import {
  createPlayerToken,
  setPlayerToken,
} from "../services/playerToken.service";

export const joinGame = async ({
  gameId,
  playerName,
  cardBack,
}: JoinGameSchemaProps) => {
  const joined = await updateGame({
    gameId,
    mutate: (game) => {
      if (game.players.length >= 2) {
        throw new ApiError("Game is full!", 409);
      }

      if (game.status !== "waiting") {
        throw new ApiError("Game already started!", 409);
      }

      const playerToken = createPlayerToken({
        gameId: game.id,
        playerIndex: 1,
      });

      game.players.push({
        id: playerToken,
        name: playerName,
        cardBack,
        ready: false,
        move: null,
        score: 0,
      });

      return { game, playerToken };
    },
  });

  if (!joined) {
    throw new ApiError("Game not found!", 404);
  }

  const { game, playerToken } = joined;

  await setPlayerToken({
    token: playerToken,
    meta: { gameId: game.id, playerIndex: 1, role: "GUEST" },
  });

  log.info({
    message: "Player joined game",
    context: { gameId: game.id, playerName },
  });
  trackAction({ action: "game_joined", attributes: { gameId: game.id } });

  return {
    gameId: game.id,
    playerToken,
    game: sanitizeGame({ game }),
  };
};
