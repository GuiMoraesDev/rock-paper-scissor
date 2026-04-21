import type { Game } from "@/@types/game.types";
import { createPlayerToken } from "@/app/api/_lib/auth";
import { sanitizeGame } from "@/app/api/_lib/game.logic";
import {
  gameExists,
  saveGame,
  savePlayerToken,
} from "@/app/api/_lib/game.repository";
import { generateGameId } from "../../services/generateGameId.service";

type CreateGameParams = {
  playerName: string;
  rounds: number;
};

type CreateGameResult = {
  gameId: string;
  playerToken: string;
  game: ReturnType<typeof sanitizeGame>;
};

export const createGame = ({
  playerName,
  rounds,
}: CreateGameParams): CreateGameResult => {
  const gameId = generateGameId({ isUnique: (id) => !gameExists(id) });
  const playerToken = createPlayerToken(gameId, 0);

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

  saveGame(gameId, game);
  savePlayerToken(playerToken, { gameId, playerIndex: 0, role: "OWNER" });

  return { gameId, playerToken, game: sanitizeGame({ game }) };
};
