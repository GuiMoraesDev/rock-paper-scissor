import { describe, expect, it } from "vitest";
import { makeMoveSchema } from "./schema";

describe("makeMoveSchema", () => {
  it("accepts rock", () => {
    const result = makeMoveSchema.safeParse({ move: "rock" });
    expect(result.success).toBe(true);
  });

  it("accepts paper", () => {
    const result = makeMoveSchema.safeParse({ move: "paper" });
    expect(result.success).toBe(true);
  });

  it("accepts scissors", () => {
    const result = makeMoveSchema.safeParse({ move: "scissors" });
    expect(result.success).toBe(true);
  });

  it("rejects unknown move", () => {
    const result = makeMoveSchema.safeParse({ move: "lizard" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      "Move must be rock, paper, or scissors",
    );
  });

  it("rejects missing move", () => {
    const result = makeMoveSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
