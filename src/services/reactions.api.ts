import type { SendReactionSchemaProps } from "@/schemas/sendReaction/schema";
import { api } from "./api";

type SendReactionPayload = SendReactionSchemaProps & { gameId: string };

export const sendReaction = async ({
  gameId,
  reaction,
}: SendReactionPayload): Promise<void> => {
  await api.post(`/api/${gameId}/reactions`, { reaction });
};
