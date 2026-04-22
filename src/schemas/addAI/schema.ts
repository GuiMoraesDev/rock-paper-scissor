import { z } from "zod";

export const addAISchema = z.object({
  difficulty: z.enum(["easy", "normal", "hard"], {
    message: "Difficulty must be easy, normal, or hard",
  }),
});

export type AddAISchemaProps = z.infer<typeof addAISchema>;
