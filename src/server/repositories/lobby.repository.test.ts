import { describe, expect, it, vi } from "vitest";
import { getGameById } from "@/server/services/game.service";
import { createGame } from "./create.repository";
import { addAIPlayer, markPlayerReady } from "./lobby.repository";
import { startTwoPlayerGame } from "./test-helpers";

vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"));

vi.mock("@/lib/monitoring", () => ({
  log: { info: vi.fn(), error: vi.fn() },
  trackAction: vi.fn(),
}));

describe("lobby.repository", () => {
  it("persists the ready flag", async () => {
    const gameId = await startTwoPlayerGame({ rounds: 3 });

    await markPlayerReady({ gameId, playerIndex: 0 });

    const game = await getGameById({ id: gameId });
    expect(game?.players[0].ready).toBe(true);
    expect(game?.status).toBe("waiting");
  });

  it("starts the game once both players are ready", async () => {
    const gameId = await startTwoPlayerGame({ rounds: 3 });

    await markPlayerReady({ gameId, playerIndex: 0 });
    await markPlayerReady({ gameId, playerIndex: 1 });

    expect((await getGameById({ id: gameId }))?.status).toBe("playing");
  });

  it("persists an added AI player", async () => {
    const { gameId } = await createGame({ playerName: "Ana", rounds: 3 });

    await addAIPlayer({ gameId, difficulty: "easy" });

    const game = await getGameById({ id: gameId });
    expect(game?.players[1].id).toBe("ai-bot");
    expect(game?.aiDifficulty).toBe("easy");
  });
});
