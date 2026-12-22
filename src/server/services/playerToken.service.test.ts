import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"));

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

  it("verifies a token after a module reload without registering it again", async () => {
    vi.stubEnv("PLAYER_TOKEN_SECRET", VALID_SECRET);
    const first = await import("./playerToken.service");
    const token = first.createPlayerToken({ gameId: "game", playerIndex: 0 });
    await first.setPlayerToken({
      token,
      meta: { gameId: "game", playerIndex: 0, role: "OWNER" },
    });

    vi.resetModules();
    const second = await import("./playerToken.service");
    const request = new Request(`http://localhost/?token=${token}`);

    expect(
      (await second.authenticateSSE({ request, gameId: "game" })).success,
    ).toBe(true);
  });
});

describe("playerToken.service storage", () => {
  const registerPlayers = async (gameId: string) => {
    const service = await import("./playerToken.service");
    const tokens = [0, 1].map((playerIndex) =>
      service.createPlayerToken({ gameId, playerIndex }),
    );
    await Promise.all(
      tokens.map((token, playerIndex) =>
        service.setPlayerToken({
          token,
          meta: { gameId, playerIndex, role: playerIndex ? "GUEST" : "OWNER" },
        }),
      ),
    );
    return { service, tokens };
  };

  it("finds a token by game and player index", async () => {
    const { service, tokens } = await registerPlayers("FIND01");

    expect(
      await service.findTokenByGameAndPlayer({
        gameId: "FIND01",
        playerIndex: 1,
      }),
    ).toBe(tokens[1]);
  });

  it("deletes every token of a game", async () => {
    const { service } = await registerPlayers("DELT01");
    const { getRedisClient } = await import("@/server/redis/client");

    await service.deleteTokensByGame({ gameId: "DELT01" });

    expect(await getRedisClient().keys("*DELT01*")).toEqual([]);
    expect(
      await service.findTokenByGameAndPlayer({
        gameId: "DELT01",
        playerIndex: 0,
      }),
    ).toBeUndefined();
  });

  it("expires a token within an hour", async () => {
    const { tokens } = await registerPlayers("TTLT01");
    const { getRedisClient } = await import("@/server/redis/client");

    const ttl = await getRedisClient().ttl(`token:${tokens[0]}`);

    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(3600);
  });

  it("rejects a signature of the wrong length with 401", async () => {
    const { service, tokens } = await registerPlayers("SIGN01");
    const [encoded] = tokens[0].split(".");
    const request = new Request(`http://localhost/?token=${encoded}.abc`);

    const auth = await service.authenticateSSE({ request, gameId: "SIGN01" });

    expect(auth.success).toBe(false);
    expect(!auth.success && auth.response.status).toBe(401);
  });
});
