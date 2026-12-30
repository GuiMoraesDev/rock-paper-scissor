import { startReactionCooldown } from "@/server/services/reaction-cooldown.service";
import { ApiError } from "@/server/utils/errors";

type ClaimReactionParams = { gameId: string; playerIndex: number };

export const claimReaction = async ({
  gameId,
  playerIndex,
}: ClaimReactionParams): Promise<void> => {
  if (!(await startReactionCooldown({ gameId, playerIndex })))
    throw new ApiError("Too fast! Wait a moment.", 429);
};
