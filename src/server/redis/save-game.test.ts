import { describe, expect, it, vi } from "vitest";
import type { Game } from "@/@types/game.types";
import { getRedisClient } from "./client";
import { saveGame } from "./save-game";

vi.mock("./client", () => import("./client.mock"));

const game: Game = {
  id: "SAVE01",
  version: 1,
  rounds: 3,
  currentRound: 1,
  hasTimer: true,
  status: "waiting",
  players: [
    {
      id: "p1",
      name: "Ana",
      cardBack: "coin",
      ready: false,
      move: null,
      score: 0,
    },
  ],
  roundResults: [],
};

describe("saveGame", () => {
  it("creates a game only when the expected version matches", async () => {
    const redis = getRedisClient();

    expect(await saveGame({ game, expectedVersion: 0, ttlSeconds: 60 })).toBe(
      true,
    );
    expect(await saveGame({ game, expectedVersion: 0, ttlSeconds: 60 })).toBe(
      false,
    );
    expect(await redis.hget("game:SAVE01:meta", "version")).toBe("1");
  });

  it("never extends a game's lifetime on later saves", async () => {
    const redis = getRedisClient();
    await saveGame({
      game: { ...game, id: "SAVE03" },
      expectedVersion: 0,
      ttlSeconds: 60,
    });

    await saveGame({
      game: { ...game, id: "SAVE03" },
      expectedVersion: 1,
      ttlSeconds: 3600,
    });

    const ttl = await redis.ttl("game:SAVE03:players");
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60);
  });

  it("rewrites every key, drops removed fields and sets the TTL", async () => {
    const redis = getRedisClient();
    await saveGame({
      game: { ...game, id: "SAVE02", rematchRequestedBy: 0 },
      expectedVersion: 0,
      ttlSeconds: 60,
    });

    await saveGame({
      game: { ...game, id: "SAVE02", players: [] },
      expectedVersion: 1,
      ttlSeconds: 30,
    });

    expect(
      await redis.hget("game:SAVE02:meta", "rematchRequestedBy"),
    ).toBeNull();
    expect(await redis.exists("game:SAVE02:players")).toBe(0);
    expect(await redis.ttl("game:SAVE02:meta")).toBe(30);
  });
});
