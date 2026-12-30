import { z } from "zod";

export const submitTimeoutSchema = z.object({
  round: z.int("Round must be a whole number").min(1, "Rounds start at 1"),
});

export type SubmitTimeoutSchemaProps = z.infer<typeof submitTimeoutSchema>;
