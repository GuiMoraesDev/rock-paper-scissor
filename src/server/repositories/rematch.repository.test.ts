import { describe, expect, it, vi } from "vitest";
import { getRedisClient } from "@/server/redis/client";
import { getGameById, hasGame } from "@/server/services/game.service";
import { findTokenByGameAndPlayer } from "@/server/services/playerToken.service";
import { submitMove } from "./game.repository";
import { markPlayerReady } from "./lobby.repository";
import {
  acceptRematch,
  denyRematch,
  requestRematch,
} from "./rematch.repository";
import { startTwoPlayerGame } from "./test-helpers";

vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"));

vi.mock("@/lib/monitoring", () => ({
  log: { info: vi.fn(), error: vi.fn() },
  trackAction: vi.fn(),
}));

const sendToPlayer = vi.hoisted(() => vi.fn());
const isPlayerOnline = vi.hoisted(() => vi.fn(async () => true));

vi.mock("@/server/services/sse-connections.service", () => ({
  dropConnections: vi.fn(),
  broadcastToGame: vi.fn(),
  sendToPlayer,
}));

vi.mock("@/server/services/player-presence.service", () => ({
  isPlayerOnline,
}));

type FinishGameParams = { hasTimer?: boolean };

const finishGame = async ({ hasTimer }: FinishGameParams = {}) => {
  const gameId = await startTwoPlayerGame({ rounds: 1, hasTimer });
  await markPlayerReady({ gameId, playerIndex: 0 });
  await markPlayerReady({ gameId, playerIndex: 1 });
  await submitMove({ gameId, playerIndex: 0, move: "rock" });
  await submitMove({ gameId, playerIndex: 1, move: "paper" });
  return gameId;
};

describe("rematch.repository", () => {
  it("creates the new game with the new token ids and deletes the old one", async () => {
    const gameId = await finishGame();
    await requestRematch({ gameId, playerIndex: 0 });

    await acceptRematch({ gameId });

    const newGameId = sendToPlayer.mock.lastCall?.[0].data.gameId;
    const newGame = await getGameById({ id: newGameId });
    const ownerToken = await findTokenByGameAndPlayer({
      gameId: newGameId,
      playerIndex: 0,
    });
    expect(await hasGame({ gameId })).toBe(false);
    expect(newGame?.players[0].id).toBe(ownerToken);
    expect(newGame?.players[1].id).not.toBe("");
  });

  it("keeps each player's card back and sends it to the clients", async () => {
    const gameId = await finishGame();
    await requestRematch({ gameId, playerIndex: 0 });

    await acceptRematch({ gameId });

    const game = sendToPlayer.mock.lastCall?.[0].data.game;
    const stored = await getGameById({ id: game.id });
    const cardBacks = [{ cardBack: "moon" }, { cardBack: "egg" }];
    expect(game.players).toMatchObject(cardBacks);
    expect(stored?.players).toMatchObject(cardBacks);
  });

  it("keeps the timer off in the rematch", async () => {
    const gameId = await finishGame({ hasTimer: false });
    await requestRematch({ gameId, playerIndex: 0 });

    await acceptRematch({ gameId });

    const newGameId = sendToPlayer.mock.lastCall?.[0].data.gameId;
    expect((await getGameById({ id: newGameId }))?.hasTimer).toBe(false);
  });

  it("removes the old game's tokens", async () => {
    const gameId = await finishGame();
    await requestRematch({ gameId, playerIndex: 0 });

    await acceptRematch({ gameId });

    expect(
      await findTokenByGameAndPlayer({ gameId, playerIndex: 0 }),
    ).toBeUndefined();
    expect(await getRedisClient().keys(`game:${gameId}:*`)).toEqual([]);
  });

  it("keeps a finished game's tokens for at most five minutes", async () => {
    const gameId = await finishGame();
    const token = await findTokenByGameAndPlayer({ gameId, playerIndex: 0 });

    const ttl = await getRedisClient().ttl(`token:${token}`);

    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(300);
  });

  it("refuses a rematch while the opponent is away", async () => {
    const gameId = await finishGame();
    isPlayerOnline.mockResolvedValueOnce(false);

    await expect(requestRematch({ gameId, playerIndex: 0 })).rejects.toThrow(
      "Bia is not connected",
    );
  });

  it("clears the pending request on deny", async () => {
    const gameId = await finishGame();
    await requestRematch({ gameId, playerIndex: 0 });

    await denyRematch({ gameId, playerIndex: 1 });

    expect(
      (await getGameById({ id: gameId }))?.rematchRequestedBy,
    ).toBeUndefined();
  });
});
