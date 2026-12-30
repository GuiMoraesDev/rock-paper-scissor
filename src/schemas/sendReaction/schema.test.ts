import { describe, expect, it } from "vitest";
import { REACTIONS } from "@/constants/reactions.constants";
import { sendReactionSchema } from "./schema";

describe("sendReactionSchema", () => {
  it.each(REACTIONS)("accepts $id", ({ id }) => {
    expect(sendReactionSchema.safeParse({ reaction: id }).success).toBe(true);
  });

  it.each(["Nice one!", "", undefined])("rejects %s", (reaction) => {
    const result = sendReactionSchema.safeParse({ reaction });
    expect(result.error?.issues[0].message).toBe("Unknown reaction");
  });
});
