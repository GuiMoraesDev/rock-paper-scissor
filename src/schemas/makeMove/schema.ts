import { z } from "zod";

export const makeMoveSchema = z.object({
  move: z.enum(["rock", "paper", "scissors"], {
    message: "Move must be rock, paper, or scissors",
  }),
});

export type MakeMoveSchemaProps = z.infer<typeof makeMoveSchema>;
