import { describe, expect, it, vi } from "vitest";
import type { Game } from "@/@types/game.types";
import {
  deleteGame,
  generateGameId,
  getGameById,
  hasGame,
  setGame,
  updateGame,
} from "./game.service";

const buildGame = (id: string): Game => ({
  id,
  rounds: 3,
  currentRound: 1,
  status: "waiting",
  players: [{ id: "p1", name: "Ana", ready: false, move: null, score: 0 }],
  roundResults: [],
});

describe("game.service", () => {
  it("returns a copy so local mutations do not leak into the store", async () => {
    await setGame({ game: buildGame("COPY01") });

    const game = await getGameById({ id: "COPY01" });
    game?.players.push({
      id: "x",
      name: "X",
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

  it("deletes a game", async () => {
    await setGame({ game: buildGame("DELE01") });

    await deleteGame({ gameId: "DELE01" });

    expect(await hasGame({ gameId: "DELE01" })).toBe(false);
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
