import type { PlayerMeta } from "@/@types/game.types";

type RedisHash = Record<string, string>;

type SerializePlayerMetaParams = { meta: PlayerMeta };

export const serializePlayerMeta = ({
  meta,
}: SerializePlayerMetaParams): RedisHash => ({
  gameId: meta.gameId,
  playerIndex: String(meta.playerIndex),
  role: meta.role,
});

export const deserializePlayerMeta = ({
  gameId,
  playerIndex,
  role,
}: RedisHash): PlayerMeta | null => {
  if (!gameId) return null;

  return {
    gameId,
    playerIndex: Number(playerIndex),
    role: role as PlayerMeta["role"],
  };
};
