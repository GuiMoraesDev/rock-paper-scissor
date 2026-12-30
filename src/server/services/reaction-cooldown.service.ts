import type { Game } from "@/@types/game.types";
import { REACTION_COOLDOWN_MS } from "@/constants/reactions.constants";
import { getRedisClient } from "../redis/client";
import { buildReactionCooldownKey } from "../redis/keys";

type StartReactionCooldownParams = { gameId: Game["id"]; playerIndex: number };

export const startReactionCooldown = async ({
  gameId,
  playerIndex,
}: StartReactionCooldownParams): Promise<boolean> => {
  const reply = await getRedisClient().set(
    buildReactionCooldownKey({ gameId, playerIndex }),
    "1",
    "PX",
    REACTION_COOLDOWN_MS,
    "NX",
  );

  return reply === "OK";
};
