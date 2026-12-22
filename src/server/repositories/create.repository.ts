import type { Game, GameState } from "@/@types/game.types";
import { log, trackAction } from "@/lib/monitoring";
import type { CreateGameSchemaProps } from "@/schemas/createGame/schema";
import { sanitizeGame } from "@/server/utils/sanitize-game";
import { generateGameId, hasGame, setGame } from "../services/game.service";
import {
  createPlayerToken,
  setPlayerToken,
} from "../services/playerToken.service";

type CreateGameResult = {
  gameId: string;
  playerToken: string;
  game: GameState;
};

export const createGame = ({
  playerName,
  rounds,
}: CreateGameSchemaProps): CreateGameResult => {
  const gameId = generateGameId({ isUnique: (id) => !hasGame(id) });
  const playerToken = createPlayerToken({
    gameId,
    playerIndex: 0,
  });

  const game: Game = {
    id: gameId,
    rounds,
    currentRound: 1,
    players: [
      {
        id: playerToken,
        name: playerName,
        ready: false,
        move: null,
        score: 0,
      },
    ],
    roundResults: [],
    status: "waiting",
  };

  setGame({ game });
  setPlayerToken({
    token: playerToken,
    meta: { gameId, playerIndex: 0, role: "OWNER" },
  });

  log.info({
    message: "Game created",
    context: { gameId, playerName, rounds },
  });
  trackAction({ action: "game_created", attributes: { gameId, rounds } });

  return { gameId, playerToken, game: sanitizeGame({ game }) };
};
