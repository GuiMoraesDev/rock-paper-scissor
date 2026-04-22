import type { Game } from "@/@types/game.types";
import { games } from "../models/games.model";

type SetGameParams = { gameId: Game["id"]; game: Game };

export const setGame = ({ gameId, game }: SetGameParams): void => {
  games.set(gameId, game);
};

export const deleteGame = (gameId: Game["id"]): void => {
  games.delete(gameId);
};

export const hasGame = (gameId: Game["id"]): boolean => {
  return games.has(gameId);
};

export const getGameCount = () => {
  return games.size;
};

export function getGameById({ id }: Pick<Game, "id">): Game | undefined {
  const normalizedGameId = id.toUpperCase();

  return games.get(normalizedGameId);
}

type GenerateGameIdParams = { isUnique: (id: string) => boolean };

export const generateGameId = ({ isUnique }: GenerateGameIdParams): string => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);

  for (let attempt = 0; attempt < 100; attempt++) {
    crypto.getRandomValues(bytes);
    const id = Array.from(bytes, (b) => chars[b % chars.length]).join("");
    if (isUnique(id)) return id;
  }

  throw new Error("Failed to generate unique game ID after maximum attempts");
};
