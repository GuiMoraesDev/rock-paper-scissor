import { describe, expect, it, vi } from "vitest";
import { getGameById } from "@/server/services/game.service";
import { advanceToNextRound, submitMove } from "./game.repository";
import { markPlayerReady } from "./lobby.repository";
import { startTwoPlayerGame } from "./test-helpers";

vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"));

vi.mock("@/lib/monitoring", () => ({
  log: { info: vi.fn(), error: vi.fn() },
  trackAction: vi.fn(),
}));

type StartPlayingParams = { rounds: number };

const startPlaying = async ({ rounds }: StartPlayingParams) => {
  const gameId = await startTwoPlayerGame({ rounds });
  await markPlayerReady({ gameId, playerIndex: 0 });
  await markPlayerReady({ gameId, playerIndex: 1 });
  return gameId;
};

describe("game.repository", () => {
  it("persists a single move", async () => {
    const gameId = await startPlaying({ rounds: 3 });

    const result = await submitMove({ gameId, playerIndex: 0, move: "rock" });

    expect(result.isRoundComplete).toBe(false);
    expect((await getGameById({ id: gameId }))?.players[0].move).toBe("rock");
  });

  it("resolves the round on the second move", async () => {
    const gameId = await startPlaying({ rounds: 3 });

    await submitMove({ gameId, playerIndex: 0, move: "rock" });
    const result = await submitMove({ gameId, playerIndex: 1, move: "paper" });

    const game = await getGameById({ id: gameId });
    expect(result.roundResult?.winner).toBe("player2");
    expect(game?.status).toBe("round-result");
    expect(game?.players[1].score).toBe(1);
    expect(game?.roundResults).toHaveLength(1);
  });

  it("finishes the game with a winner after the last round", async () => {
    const gameId = await startPlaying({ rounds: 1 });

    await submitMove({ gameId, playerIndex: 0, move: "rock" });
    const result = await submitMove({
      gameId,
      playerIndex: 1,
      move: "scissors",
    });

    const game = await getGameById({ id: gameId });
    expect(result.isFinished).toBe(true);
    expect(game?.status).toBe("finished");
    expect(game?.winner).toBe("player1");
  });

  it("resolves the round when both players move at the same time", async () => {
    const gameId = await startPlaying({ rounds: 3 });

    await Promise.all([
      submitMove({ gameId, playerIndex: 0, move: "rock" }),
      submitMove({ gameId, playerIndex: 1, move: "scissors" }),
    ]);

    const game = await getGameById({ id: gameId });
    expect(game?.status).toBe("round-result");
    expect(game?.roundResults[0].moves).toEqual(["rock", "scissors"]);
  });

  it("persists the next round", async () => {
    const gameId = await startPlaying({ rounds: 3 });
    await submitMove({ gameId, playerIndex: 0, move: "rock" });
    await submitMove({ gameId, playerIndex: 1, move: "rock" });

    await advanceToNextRound({ gameId });

    const game = await getGameById({ id: gameId });
    expect(game?.currentRound).toBe(2);
    expect(game?.status).toBe("playing");
    expect(game?.players.map((player) => player.move)).toEqual([null, null]);
  });
});
