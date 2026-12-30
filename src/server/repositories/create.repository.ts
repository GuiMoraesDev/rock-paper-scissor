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

export const createGame = async ({
  playerName,
  rounds,
  cardBack,
  hasTimer,
}: CreateGameSchemaProps): Promise<CreateGameResult> => {
  const gameId = await generateGameId({
    isUnique: async (id) => !(await hasGame({ gameId: id })),
  });
  const playerToken = createPlayerToken({
    gameId,
    playerIndex: 0,
  });

  const game: Game = {
    id: gameId,
    version: 1,
    rounds,
    hasTimer,
    currentRound: 1,
    players: [
      {
        id: playerToken,
        name: playerName,
        cardBack,
        ready: false,
        move: null,
        score: 0,
      },
    ],
    roundResults: [],
    status: "waiting",
  };

  await setGame({ game });
  await setPlayerToken({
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
