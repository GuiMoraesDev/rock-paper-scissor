import type { Game } from "@/@types/game.types";
import { games } from "../models/games.model";

type SetGameParams = { game: Game };

export const setGame = async ({ game }: SetGameParams): Promise<void> => {
  games.set(game.id, structuredClone(game));
};

type GameIdParams = { gameId: Game["id"] };

export const deleteGame = async ({ gameId }: GameIdParams): Promise<void> => {
  games.delete(gameId);
};

export const hasGame = async ({ gameId }: GameIdParams): Promise<boolean> => {
  return games.has(gameId);
};

type GetGameByIdParams = Pick<Game, "id">;

export const getGameById = async ({
  id,
}: GetGameByIdParams): Promise<Game | undefined> => {
  const game = games.get(id.toUpperCase());

  return game && structuredClone(game);
};

type UpdateGameParams<Result> = {
  gameId: Game["id"];
  mutate: (game: Game) => Result;
};

export const updateGame = async <Result>({
  gameId,
  mutate,
}: UpdateGameParams<Result>): Promise<Result | undefined> => {
  const stored = games.get(gameId.toUpperCase());
  if (!stored) return undefined;

  const game = structuredClone(stored);
  const result = mutate(game);
  games.set(game.id, game);

  return result;
};

type GenerateGameIdParams = { isUnique: (id: string) => Promise<boolean> };

export const generateGameId = async ({
  isUnique,
}: GenerateGameIdParams): Promise<string> => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);

  for (let attempt = 0; attempt < 100; attempt++) {
    crypto.getRandomValues(bytes);
    const id = Array.from(bytes, (b) => chars[b % chars.length]).join("");
    if (await isUnique(id)) return id;
  }

  throw new Error("Failed to generate unique game ID after maximum attempts");
};
