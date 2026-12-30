import { describe, expect, it, vi } from "vitest";
import { getGameById } from "@/server/services/game.service";
import { authenticateSSE } from "@/server/services/playerToken.service";
import { createGame } from "./create.repository";
import { joinGame } from "./join.repository";
import { addAIPlayer, kickPlayer, markPlayerReady } from "./lobby.repository";
import { startTwoPlayerGame } from "./test-helpers";

vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"));

vi.mock("@/server/services/sse-connections.service", () => ({
  broadcastToGame: vi.fn(),
  removeConnection: vi.fn(),
  removeGameConnections: vi.fn(),
  sendToPlayer: vi.fn(),
}));

vi.mock("@/lib/monitoring", () => ({
  log: { info: vi.fn(), error: vi.fn() },
  trackAction: vi.fn(),
}));

describe("lobby.repository", () => {
  it("persists the ready flag", async () => {
    const gameId = await startTwoPlayerGame({ rounds: 3, hasTimer: true });

    await markPlayerReady({ gameId, playerIndex: 0 });

    const game = await getGameById({ id: gameId });
    expect(game?.players[0].ready).toBe(true);
    expect(game?.status).toBe("waiting");
  });

  it("starts the game once both players are ready", async () => {
    const gameId = await startTwoPlayerGame({ rounds: 3, hasTimer: true });

    await markPlayerReady({ gameId, playerIndex: 0 });
    await markPlayerReady({ gameId, playerIndex: 1 });

    expect((await getGameById({ id: gameId }))?.status).toBe("playing");
  });

  it("refuses the ready action once the match started", async () => {
    const gameId = await startTwoPlayerGame({ rounds: 3 });
    await markPlayerReady({ gameId, playerIndex: 0 });
    await markPlayerReady({ gameId, playerIndex: 1 });

    await expect(markPlayerReady({ gameId, playerIndex: 0 })).rejects.toThrow(
      "Game already started",
    );
  });

  it("forgets the AI's difficulty when the AI is kicked", async () => {
    const { gameId } = await createGame({
      playerName: "Ana",
      rounds: 3,
      cardBack: "moon",
      hasTimer: true,
    });
    await addAIPlayer({ gameId, difficulty: "hard" });

    await kickPlayer({ gameId });

    expect((await getGameById({ id: gameId }))?.aiDifficulty).toBeUndefined();
  });

  it("revokes the kicked player's token", async () => {
    const { gameId } = await createGame({
      playerName: "Ana",
      rounds: 3,
      cardBack: "moon",
      hasTimer: true,
    });
    const { playerToken } = await joinGame({
      gameId,
      playerName: "Bia",
      cardBack: "egg",
    });

    await kickPlayer({ gameId });

    const request = new Request(`http://localhost/?token=${playerToken}`);
    expect((await authenticateSSE({ request, gameId })).success).toBe(false);
    expect((await getGameById({ id: gameId }))?.players).toHaveLength(1);
  });

  it("persists an added AI player", async () => {
    const { gameId } = await createGame({
      playerName: "Ana",
      rounds: 3,
      cardBack: "moon",
      hasTimer: true,
    });

    await addAIPlayer({ gameId, difficulty: "easy" });

    const game = await getGameById({ id: gameId });
    expect(game?.players[1].id).toBe("ai-bot");
    expect(game?.aiDifficulty).toBe("easy");
    expect(["coin", "egg", "ghost"]).toContain(game?.players[1].cardBack);
  });
});
