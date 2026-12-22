import type { Game } from "@/@types/game.types";
import { getRedisClient } from "./client";
import { serializeGame } from "./game.serializer";
import { buildGameKeys } from "./keys";

const SAVE_GAME_SCRIPT = `
local current = redis.call("HGET", KEYS[1], "version") or "0"
if current ~= ARGV[1] then return 0 end

local ttl = tonumber(ARGV[2]) * 1000
local remaining = redis.call("PTTL", KEYS[1])
if remaining > 0 and remaining < ttl then ttl = remaining end

local metaEnd = 4 + tonumber(ARGV[3])
local playersEnd = metaEnd + tonumber(ARGV[4])

redis.call("DEL", KEYS[1], KEYS[2], KEYS[3])
redis.call("HSET", KEYS[1], "version", tostring(tonumber(ARGV[1]) + 1))
for i = 5, metaEnd, 2 do redis.call("HSET", KEYS[1], ARGV[i], ARGV[i + 1]) end
for i = metaEnd + 1, playersEnd do redis.call("RPUSH", KEYS[2], ARGV[i]) end
for i = playersEnd + 1, #ARGV do redis.call("RPUSH", KEYS[3], ARGV[i]) end
for i = 1, 4 do redis.call("PEXPIRE", KEYS[i], ttl) end

return 1
`;

type SaveGameParams = {
  game: Game;
  expectedVersion: number;
  ttlSeconds: number;
};

export const saveGame = async ({
  game,
  expectedVersion,
  ttlSeconds,
}: SaveGameParams): Promise<boolean> => {
  const { meta, players, rounds } = serializeGame({ game });
  const keys = buildGameKeys({ gameId: game.id });
  const metaArgs = Object.entries(meta).flat();

  const saved = await getRedisClient().eval(
    SAVE_GAME_SCRIPT,
    4,
    keys.meta,
    keys.players,
    keys.rounds,
    keys.tokens,
    String(expectedVersion),
    String(ttlSeconds),
    String(metaArgs.length),
    String(players.length),
    ...metaArgs,
    ...players,
    ...rounds,
  );

  return saved === 1;
};
