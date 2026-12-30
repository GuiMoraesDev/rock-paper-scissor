import { z } from "zod";
import { REACTIONS } from "@/constants/reactions.constants";

export const sendReactionSchema = z.object({
  reaction: z.enum(
    REACTIONS.map(({ id }) => id),
    { message: "Unknown reaction" },
  ),
});

export type SendReactionSchemaProps = z.infer<typeof sendReactionSchema>;
