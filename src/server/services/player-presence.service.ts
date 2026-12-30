import type { Token } from "@/@types/game.types";
import { getRedisClient } from "../redis/client";
import { MAX_GAME_LIFETIME_SECONDS } from "../redis/game-ttl";
import { buildPresenceKey } from "../redis/keys";

type Presence = "online" | "away" | "gone";

type TokenParams = { token: Token };

type PlayerConnection = TokenParams & { connectionId: string };

type PresenceValueParams = { presence: Presence; connectionId: string };

const buildPresenceValue = ({ presence, connectionId }: PresenceValueParams) =>
  `${presence}:${connectionId}`;

export const markPlayerOnline = async ({
  token,
  connectionId,
}: PlayerConnection): Promise<void> => {
  await getRedisClient().set(
    buildPresenceKey({ token }),
    buildPresenceValue({ presence: "online", connectionId }),
    "EX",
    MAX_GAME_LIFETIME_SECONDS,
  );
};

const CHANGE_PRESENCE_SCRIPT = `
if redis.call("GET", KEYS[1]) ~= ARGV[1] then return 0 end
redis.call("SET", KEYS[1], ARGV[2], "EX", ARGV[3])
return 1
`;

type ChangePresenceParams = PlayerConnection & { from: Presence; to: Presence };

const changePresence = async ({
  token,
  connectionId,
  from,
  to,
}: ChangePresenceParams): Promise<boolean> => {
  const changed = await getRedisClient().eval(
    CHANGE_PRESENCE_SCRIPT,
    1,
    buildPresenceKey({ token }),
    buildPresenceValue({ presence: from, connectionId }),
    buildPresenceValue({ presence: to, connectionId }),
    String(MAX_GAME_LIFETIME_SECONDS),
  );

  return changed === 1;
};

export const markPlayerAway = (player: PlayerConnection): Promise<boolean> =>
  changePresence({ ...player, from: "online", to: "away" });

export const markPlayerGone = (player: PlayerConnection): Promise<boolean> =>
  changePresence({ ...player, from: "away", to: "gone" });

type HasPresenceParams = TokenParams & { presence: Presence };

const hasPresence = async ({
  token,
  presence,
}: HasPresenceParams): Promise<boolean> => {
  const value = await getRedisClient().get(buildPresenceKey({ token }));

  return value?.startsWith(`${presence}:`) ?? false;
};

export const isPlayerOnline = ({ token }: TokenParams): Promise<boolean> =>
  hasPresence({ token, presence: "online" });

export const isPlayerAway = ({ token }: TokenParams): Promise<boolean> =>
  hasPresence({ token, presence: "away" });
