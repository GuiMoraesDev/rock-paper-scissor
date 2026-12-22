import { describe, expect, it } from "vitest";
import { addAISchema } from "./schema";

describe("addAISchema", () => {
  it("accepts easy difficulty", () => {
    const result = addAISchema.safeParse({ difficulty: "easy" });
    expect(result.success).toBe(true);
  });

  it("accepts normal difficulty", () => {
    const result = addAISchema.safeParse({ difficulty: "normal" });
    expect(result.success).toBe(true);
  });

  it("accepts hard difficulty", () => {
    const result = addAISchema.safeParse({ difficulty: "hard" });
    expect(result.success).toBe(true);
  });

  it("rejects unknown difficulty", () => {
    const result = addAISchema.safeParse({ difficulty: "impossible" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      "Difficulty must be easy, normal, or hard",
    );
  });

  it("rejects missing difficulty", () => {
    const result = addAISchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
