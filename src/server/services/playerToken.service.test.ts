import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./game.service", () => ({
  getGameById: async () => ({ id: "game" }),
}));

const VALID_SECRET =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("playerToken.service PLAYER_TOKEN_SECRET validation", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });

  it("throws when PLAYER_TOKEN_SECRET is not set", async () => {
    vi.stubEnv("PLAYER_TOKEN_SECRET", undefined);

    await expect(import("./playerToken.service")).rejects.toThrow(
      "PLAYER_TOKEN_SECRET env var is not set",
    );
  });

  it("throws when PLAYER_TOKEN_SECRET is not 64 hex chars", async () => {
    vi.stubEnv("PLAYER_TOKEN_SECRET", "abc123");

    await expect(import("./playerToken.service")).rejects.toThrow(
      "64-character hex string",
    );
  });

  it("creates a signed token with a valid 64-char hex secret", async () => {
    vi.stubEnv("PLAYER_TOKEN_SECRET", VALID_SECRET);

    const { createPlayerToken } = await import("./playerToken.service");

    expect(createPlayerToken({ gameId: "game", playerIndex: 0 })).toMatch(
      /^[\w-]+\.[\w-]+$/,
    );
  });

  it("verifies a token after a module reload with the same secret", async () => {
    vi.stubEnv("PLAYER_TOKEN_SECRET", VALID_SECRET);
    const first = await import("./playerToken.service");
    const token = first.createPlayerToken({ gameId: "game", playerIndex: 0 });
    first.setPlayerToken({
      token,
      meta: { gameId: "game", playerIndex: 0, role: "OWNER" },
    });

    vi.resetModules();
    const second = await import("./playerToken.service");
    const request = new Request(`http://localhost/?token=${token}`);
    second.setPlayerToken({
      token,
      meta: { gameId: "game", playerIndex: 0, role: "OWNER" },
    });

    expect(
      (await second.authenticateSSE({ request, gameId: "game" })).success,
    ).toBe(true);
  });
});
