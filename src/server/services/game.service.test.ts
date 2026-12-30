import { describe, expect, it, vi } from "vitest";
import type { Game } from "@/@types/game.types";
import { getRedisClient } from "@/server/redis/client";
import {
  deleteGame,
  generateGameId,
  getGameById,
  hasGame,
  markGameAbandoned,
  setGame,
  updateGame,
} from "./game.service";

vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"));

const buildGame = (id: string): Game => ({
  id,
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
});

describe("game.service", () => {
  it("returns a copy so local mutations do not leak into the store", async () => {
    await setGame({ game: buildGame("COPY01") });

    const game = await getGameById({ id: "COPY01" });
    game?.players.push({
      id: "x",
      name: "X",
      cardBack: "coin",
      ready: true,
      move: null,
      score: 0,
    });

    expect((await getGameById({ id: "COPY01" }))?.players).toHaveLength(1);
  });

  it("persists the changes made by updateGame and returns its result", async () => {
    await setGame({ game: buildGame("UPDT01") });

    const result = await updateGame({
      gameId: "UPDT01",
      mutate: (game) => {
        game.status = "ready";
        return "done";
      },
    });

    expect(result).toBe("done");
    expect((await getGameById({ id: "UPDT01" }))?.status).toBe("ready");
  });

  it("applies concurrent updates to the same game", async () => {
    await setGame({ game: buildGame("CONC01") });

    await Promise.all(
      [0, 1].map((score) =>
        updateGame({
          gameId: "CONC01",
          mutate: (game) => {
            game.players.push({
              id: `p${score}`,
              name: "X",
              cardBack: "coin",
              ready: false,
              move: null,
              score,
            });
          },
        }),
      ),
    );

    expect((await getGameById({ id: "CONC01" }))?.players).toHaveLength(3);
  });

  it("returns undefined when updating an unknown game", async () => {
    const mutate = vi.fn();

    expect(await updateGame({ gameId: "NOPE01", mutate })).toBeUndefined();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("deletes every key of a game", async () => {
    await setGame({ game: buildGame("DELE01") });

    await deleteGame({ gameId: "DELE01" });

    expect(await hasGame({ gameId: "DELE01" })).toBe(false);
    expect(
      await getRedisClient().exists(
        "game:DELE01:meta",
        "game:DELE01:players",
        "game:DELE01:rounds",
      ),
    ).toBe(0);
  });

  it("round-trips a game through Redis", async () => {
    const game = buildGame("TRIP01");

    await setGame({ game });

    expect(await getGameById({ id: "trip01" })).toEqual(game);
  });

  it("refuses to create a game twice", async () => {
    await setGame({ game: buildGame("DUPE01") });

    await expect(setGame({ game: buildGame("DUPE01") })).rejects.toThrow();
  });

  it("keeps an active game for at most an hour", async () => {
    await setGame({ game: buildGame("TTLA01") });

    const ttl = await getRedisClient().ttl("game:TTLA01:meta");
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(3600);
  });

  it("ends a game one hour after it was created, however active it is", async () => {
    await setGame({ game: buildGame("LONG01") });
    await getRedisClient().expire("game:LONG01:meta", 5);

    await updateGame({
      gameId: "LONG01",
      mutate: (game) => {
        game.currentRound = 2;
      },
    });
    await markGameAbandoned({ gameId: "LONG01" });

    expect(await getRedisClient().ttl("game:LONG01:meta")).toBeLessThanOrEqual(
      5,
    );
  });

  it("keeps a finished game for at most five minutes", async () => {
    await setGame({ game: buildGame("TTLF01") });

    await updateGame({
      gameId: "TTLF01",
      mutate: (game) => {
        game.status = "finished";
      },
    });

    const ttl = await getRedisClient().ttl("game:TTLF01:players");
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(300);
  });

  it("keeps an abandoned game for ten minutes", async () => {
    await setGame({ game: buildGame("EXPI01") });

    await markGameAbandoned({ gameId: "EXPI01" });

    expect(await getRedisClient().ttl("game:EXPI01:rounds")).toBe(-2);
    expect(await getRedisClient().ttl("game:EXPI01:meta")).toBe(600);
  });

  it("skips an id when isUnique resolves false", async () => {
    const isUnique = vi
      .fn<(id: string) => Promise<boolean>>()
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);

    const id = await generateGameId({ isUnique });

    expect(isUnique).toHaveBeenCalledTimes(2);
    expect(id).toBe(isUnique.mock.calls[1][0]);
  });
});
