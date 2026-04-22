import { sanitizeGame } from "@/app/api/_lib/game.logic";
import { ApiError } from "@/lib/utils/errors";
import type { JoinGameSchemaProps } from "@/schemas/joinGame/schema";
import { getGameById } from "../services/game.service";
import {
  createPlayerToken,
  setPlayerToken,
} from "../services/playerToken.service";

export const joinGame = ({ gameId, playerName }: JoinGameSchemaProps) => {
  const game = getGameById({ id: gameId });

  if (!game) {
    throw new ApiError("Game not found!", 404);
  }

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
    ready: false,
    move: null,
    score: 0,
  });

  setPlayerToken({
    token: playerToken,
    meta: { gameId: game.id, playerIndex: 1, role: "GUEST" },
  });

  console.log(`${playerName} joined game ${game.id}`);

  return {
    gameId: game.id,
    playerToken,
    game: sanitizeGame({ game }),
  };
};
