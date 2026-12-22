import { describe, expect, it } from "vitest";
import { buildGameKeys, buildTokenKey } from "./keys";

describe("redis keys", () => {
  it("builds every key owned by a game", () => {
    expect(buildGameKeys({ gameId: "ABC123" })).toEqual({
      meta: "game:ABC123:meta",
      players: "game:ABC123:players",
      rounds: "game:ABC123:rounds",
      tokens: "game:ABC123:tokens",
    });
  });

  it("builds a token key", () => {
    expect(buildTokenKey({ token: "abc.def" })).toBe("token:abc.def");
  });
});
