import { Redis } from "ioredis";

type GlobalWithRedis = typeof globalThis & { __redis?: Redis };

export const getRedisClient = (): Redis => {
  const globalWithRedis = globalThis as GlobalWithRedis;

  globalWithRedis.__redis ??= new Redis(
    process.env.REDIS_URL ?? "redis://localhost:6379",
    { lazyConnect: true, maxRetriesPerRequest: 3 },
  );

  return globalWithRedis.__redis;
};
