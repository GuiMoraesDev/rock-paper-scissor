import type { Game } from "@/@types/game.types";
import { getRedisClient } from "./client";
import { buildGameKeys, buildTokenKey } from "./keys";

type RefreshGameTTLParams = { gameId: Game["id"]; ttlSeconds: number };

export const refreshGameTTL = async ({
  gameId,
  ttlSeconds,
}: RefreshGameTTLParams): Promise<void> => {
  const redis = getRedisClient();
  const gameKeys = buildGameKeys({ gameId });
  const tokens = await redis.smembers(gameKeys.tokens);
  const remaining = await redis.ttl(gameKeys.meta);
  const cappedTTL =
    remaining > 0 ? Math.min(remaining, ttlSeconds) : ttlSeconds;
  const keys = [
    ...Object.values(gameKeys),
    ...tokens.map((token) => buildTokenKey({ token })),
  ];
  const transaction = redis.multi();

  keys.forEach((key) => {
    transaction.expire(key, cappedTTL);
  });

  await transaction.exec();
};
