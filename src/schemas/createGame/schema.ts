import { z } from "zod";
import { ROUNDS_OPTIONS } from "@/constants/rounds.constants";
import { cardBackSchema } from "../cardBack/schema";

export const createGameSchema = z.object({
  playerName: z
    .string()
    .min(1, "Hey, whoever-you-are, you can't play without a name.")
    .max(20, "It can't be that long (You hear yourself?)"),
  rounds: z
    .number()
    .refine((val) => (ROUNDS_OPTIONS as readonly number[]).includes(val), {
      message: "Wanna play forever? Pick the number of rounds",
    }),
  cardBack: cardBackSchema,
  hasTimer: z.boolean().default(true),
});

export type CreateGameFormProps = z.input<typeof createGameSchema>;

export type CreateGameSchemaProps = z.infer<typeof createGameSchema>;
