import { describe, expect, it } from "vitest";
import { submitTimeoutSchema } from "./schema";

describe("submitTimeoutSchema", () => {
  it("accepts a round number", () => {
    expect(submitTimeoutSchema.safeParse({ round: 1 }).success).toBe(true);
  });

  it.each([0, 1.5, "1", undefined])("rejects %s as a round", (round) => {
    expect(submitTimeoutSchema.safeParse({ round }).success).toBe(false);
  });
});
