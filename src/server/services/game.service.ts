import type { Game } from "@/@types/game.types";
import { getRedisClient } from "../redis/client";
import { deserializeGame } from "../redis/game.serializer";
import {
  ABANDONED_GAME_TTL_SECONDS,
  FINISHED_GAME_TTL_SECONDS,
  MAX_GAME_LIFETIME_SECONDS,
} from "../redis/game-ttl";
import { buildGameKeys } from "../redis/keys";
import { refreshGameTTL } from "../redis/refresh-game-ttl";
import { saveGame } from "../redis/save-game";

const MAX_UPDATE_ATTEMPTS = 5;

type GameIdParams = { gameId: Game["id"] };

const buildNormalizedGameKeys = ({ gameId }: GameIdParams) =>
  buildGameKeys({ gameId: gameId.toUpperCase() });

type SelectTTLParams = { game: Game };

const selectTTL = ({ game }: SelectTTLParams): number =>
  game.status === "finished"
    ? FINISHED_GAME_TTL_SECONDS
    : MAX_GAME_LIFETIME_SECONDS;

type RedisHash = Record<string, string>;

const readGame = async ({
  gameId,
}: GameIdParams): Promise<Game | undefined> => {
  const keys = buildNormalizedGameKeys({ gameId });
  const replies =
    (await getRedisClient()
      .pipeline()
      .hgetall(keys.meta)
      .lrange(keys.players, 0, -1)
      .lrange(keys.rounds, 0, -1)
      .exec()) ?? [];

  const [meta = {}, players = [], rounds = []] = replies.map(
    ([error, reply]) => {
      if (error) throw error;
      return reply;
    },
  ) as [RedisHash?, string[]?, string[]?];

  return deserializeGame({ meta, players, rounds }) ?? undefined;
};

type SetGameParams = { game: Game };

export const setGame = async ({ game }: SetGameParams): Promise<void> => {
  const saved = await saveGame({
    game,
    expectedVersion: 0,
    ttlSeconds: selectTTL({ game }),
  });

  if (!saved) throw new Error(`Game ${game.id} already exists`);
};

export const deleteGame = async ({ gameId }: GameIdParams): Promise<void> => {
  const keys = buildNormalizedGameKeys({ gameId });

  await getRedisClient().del(keys.meta, keys.players, keys.rounds);
};

export const hasGame = async ({ gameId }: GameIdParams): Promise<boolean> => {
  const keys = buildNormalizedGameKeys({ gameId });

  return (await getRedisClient().exists(keys.meta)) === 1;
};

export const markGameAbandoned = async ({
  gameId,
}: GameIdParams): Promise<void> => {
  await refreshGameTTL({
    gameId: gameId.toUpperCase(),
    ttlSeconds: ABANDONED_GAME_TTL_SECONDS,
  });
};

type GetGameByIdParams = Pick<Game, "id">;

export const getGameById = async ({
  id,
}: GetGameByIdParams): Promise<Game | undefined> => {
  return readGame({ gameId: id });
};

type UpdateGameParams<Result> = {
  gameId: Game["id"];
  mutate: (game: Game) => Result;
};

export const updateGame = async <Result>({
  gameId,
  mutate,
}: UpdateGameParams<Result>): Promise<Result | undefined> => {
  for (let attempt = 0; attempt < MAX_UPDATE_ATTEMPTS; attempt++) {
    const game = await readGame({ gameId });
    if (!game) return undefined;

    const expectedVersion = game.version++;
    const result = mutate(game);
    const ttlSeconds = selectTTL({ game });
    const saved = await saveGame({
      game,
      expectedVersion,
      ttlSeconds,
    });
    if (!saved) continue;

    if (game.status === "finished") {
      await refreshGameTTL({ gameId: game.id, ttlSeconds });
    }

    return result;
  }

  throw new Error(`Game ${gameId} changed too often to update`);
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
