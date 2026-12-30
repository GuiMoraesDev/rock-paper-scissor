import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ROUND_TIME_MS } from "@/constants/rounds.constants";
import { getGameById } from "@/server/services/game.service";
import { sanitizeGame } from "@/server/utils/sanitize-game";
import { createGame } from "./create.repository";
import {
  advanceToNextRound,
  submitMove,
  submitTimeout,
} from "./game.repository";
import { addAIPlayer, markPlayerReady } from "./lobby.repository";
import { startTwoPlayerGame } from "./test-helpers";

vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"));

vi.mock("@/lib/monitoring", () => ({
  log: { info: vi.fn(), error: vi.fn() },
  trackAction: vi.fn(),
}));

const broadcastToGame = vi.hoisted(() => vi.fn());

vi.mock("@/server/services/sse-connections.service", () => ({
  broadcastToGame,
}));

type StartPlayingParams = { hasTimer?: boolean };

const startPlaying = async ({ hasTimer }: StartPlayingParams = {}) => {
  const gameId = await startTwoPlayerGame({ rounds: 3, hasTimer });
  await markPlayerReady({ gameId, playerIndex: 0 });
  await markPlayerReady({ gameId, playerIndex: 1 });
  return gameId;
};

type ReadGameParams = { gameId: string };

const readGame = async ({ gameId }: ReadGameParams) => {
  const game = await getGameById({ id: gameId });
  if (!game) throw new Error("Game not found");
  return game;
};

const letTimeRunOut = () => vi.setSystemTime(Date.now() + ROUND_TIME_MS);

describe("round timeout", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    broadcastToGame.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("sends the time left, measured when the game is sent", async () => {
    const gameId = await startPlaying();
    vi.setSystemTime(Date.now() + 4000);

    const state = sanitizeGame({ game: await readGame({ gameId }) });

    expect(state.roundTimeLeftMs).toBe(ROUND_TIME_MS - 4000);
    expect(state).not.toHaveProperty("roundDeadline");
  });

  it("refuses an early timeout", async () => {
    const gameId = await startPlaying();
    vi.setSystemTime(Date.now() + ROUND_TIME_MS - 1);

    await expect(submitTimeout({ gameId, round: 1 })).rejects.toMatchObject({
      status: 425,
    });
    expect((await readGame({ gameId })).status).toBe("playing");
  });

  it("fills only the missing move and broadcasts the result", async () => {
    const gameId = await startPlaying();
    await submitMove({ gameId, playerIndex: 0, move: "paper" });
    letTimeRunOut();

    await submitTimeout({ gameId, round: 1 });

    const [result] = (await readGame({ gameId })).roundResults;
    expect(result.moves[0]).toBe("paper");
    expect(result.moves[1]).toBeTruthy();
    expect(result.pickedByTick).toEqual([false, true]);
    expect(broadcastToGame).toHaveBeenLastCalledWith(
      expect.objectContaining({ event: "round-result" }),
    );
  });

  it("scores once when both players time out together", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const gameId = await startPlaying();
    await submitMove({ gameId, playerIndex: 0, move: "paper" });
    broadcastToGame.mockClear();
    letTimeRunOut();

    await Promise.all([
      submitTimeout({ gameId, round: 1 }),
      submitTimeout({ gameId, round: 1 }),
    ]);

    const game = await readGame({ gameId });
    expect(game.roundResults).toHaveLength(1);
    expect(game.players.map((player) => player.score)).toEqual([1, 0]);
    expect(broadcastToGame).toHaveBeenCalledTimes(2);
    vi.mocked(Math.random).mockRestore();
  });

  it("refuses a late timeout from the previous round", async () => {
    const gameId = await startPlaying();
    letTimeRunOut();
    await submitTimeout({ gameId, round: 1 });
    await advanceToNextRound({ gameId });
    letTimeRunOut();

    await expect(submitTimeout({ gameId, round: 1 })).rejects.toMatchObject({
      status: 409,
    });
    expect((await readGame({ gameId })).roundResults).toHaveLength(1);
  });

  it("accepts a move after the deadline when nobody timed out", async () => {
    const gameId = await startPlaying();
    letTimeRunOut();

    await submitMove({ gameId, playerIndex: 0, move: "rock" });

    expect((await readGame({ gameId })).players[0].move).toBe("rock");
  });

  it("has no timer when the creator turned it off", async () => {
    const gameId = await startPlaying({ hasTimer: false });

    expect((await readGame({ gameId })).roundDeadline).toBeUndefined();
    await expect(submitTimeout({ gameId, round: 1 })).rejects.toMatchObject({
      status: 409,
    });
  });

  it("has no timer against the AI", async () => {
    const { gameId } = await createGame({
      playerName: "Ana",
      rounds: 3,
      cardBack: "moon",
      hasTimer: true,
    });
    await addAIPlayer({ gameId, difficulty: "easy" });
    await markPlayerReady({ gameId, playerIndex: 0 });
    await submitMove({ gameId, playerIndex: 0, move: "rock" });
    await advanceToNextRound({ gameId });

    const game = await readGame({ gameId });
    expect(game.status).toBe("playing");
    expect(game.roundDeadline).toBeUndefined();
  });
});
