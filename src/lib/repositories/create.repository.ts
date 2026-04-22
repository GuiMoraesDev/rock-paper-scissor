import type { Game } from "@/@types/game.types";
import { sanitizeGame } from "@/app/api/_lib/game.logic";
import type { CreateGameSchemaProps } from "@/schemas/createGame/schema";
import { generateGameId, hasGame, setGame } from "../services/game.service";
import {
  createPlayerToken,
  setPlayerToken,
} from "../services/playerToken.service";

type CreateGameResult = {
  gameId: string;
  playerToken: string;
  game: ReturnType<typeof sanitizeGame>;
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

  setGame({ gameId, game });
  setPlayerToken({
    token: playerToken,
    meta: { gameId, playerIndex: 0, role: "OWNER" },
  });

  return { gameId, playerToken, game: sanitizeGame({ game }) };
};
