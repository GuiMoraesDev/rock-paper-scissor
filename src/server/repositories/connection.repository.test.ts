import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRedisClient } from "@/server/redis/client";
import { updateGame } from "@/server/services/game.service";
import {
  deletePlayerToken,
  findTokenByGameAndPlayer,
} from "@/server/services/playerToken.service";
import type { SSEController } from "@/server/services/sse-connections.service";
import {
  closePlayerConnection,
  openPlayerConnection,
} from "./connection.repository";
import { startTwoPlayerGame } from "./test-helpers";

vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"));

vi.mock("@/lib/monitoring", () => ({
  captureError: vi.fn(),
  log: { info: vi.fn(), error: vi.fn() },
  trackAction: vi.fn(),
}));

const connectPlayer = async ({
  gameId,
  playerIndex,
}: {
  gameId: string;
  playerIndex: number;
}) => {
  const token = (await findTokenByGameAndPlayer({ gameId, playerIndex })) ?? "";
  const enqueue = vi.fn();
  const player = {
    gameId,
    token,
    playerIndex,
    controller: { enqueue } as unknown as SSEController,
  };
  await openPlayerConnection(player);

  return {
    ...player,
    readEvents: () =>
      enqueue.mock.calls.map(([chunk]) => new TextDecoder().decode(chunk)),
  };
};

const connectBothPlayers = async () => {
  const gameId = await startTwoPlayerGame({ rounds: 3 });
  const ana = await connectPlayer({ gameId, playerIndex: 0 });
  const bia = await connectPlayer({ gameId, playerIndex: 1 });
  return { gameId, ana, bia };
};

const settleRedis = () => new Promise((resolve) => setImmediate(resolve));

const passWaitingTime = async () => {
  await vi.advanceTimersByTimeAsync(30_000);
  for (let i = 0; i < 10; i++) await settleRedis();
};

describe("connection.repository", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("ignores an old connection that closes after a newer one opened", async () => {
    const { gameId, ana, bia } = await connectBothPlayers();
    const newBia = await connectPlayer({ gameId, playerIndex: 1 });

    await closePlayerConnection(bia);
    await passWaitingTime();
    await closePlayerConnection(ana);

    expect(ana.readEvents().join()).not.toMatch(
      /event: player-(reconnecting|disconnected)/,
    );
    expect(newBia.readEvents().at(-1)).toContain("event: player-reconnecting");
  });

  it("resumes when the player returns within 30 seconds", async () => {
    const { gameId, ana, bia } = await connectBothPlayers();

    await closePlayerConnection(bia);
    expect(ana.readEvents().at(-1)).toBe(
      'event: player-reconnecting\ndata: {"playerName":"Bia"}\n\n',
    );
    const newAna = await connectPlayer({ gameId, playerIndex: 0 });
    expect(newAna.readEvents()[0]).toContain('"reconnectingPlayerName":"Bia"');

    await connectPlayer({ gameId, playerIndex: 1 });
    await passWaitingTime();

    expect(newAna.readEvents().at(-1)).toContain("event: player-reconnected");
  });

  it("reports the player as disconnected after 30 seconds", async () => {
    const { ana, bia } = await connectBothPlayers();

    await closePlayerConnection(bia);
    await passWaitingTime();

    expect(ana.readEvents().at(-1)).toBe(
      'event: player-disconnected\ndata: {"playerName":"Bia"}\n\n',
    );
  });

  it("does not wait for a player whose token was revoked", async () => {
    const { gameId, ana, bia } = await connectBothPlayers();
    const eventCount = ana.readEvents().length;

    await deletePlayerToken({ gameId, token: bia.token });
    await closePlayerConnection(bia);
    await passWaitingTime();

    expect(ana.readEvents()).toHaveLength(eventCount);
  });

  it("stays silent on a finished game unless a rematch is pending", async () => {
    const { gameId, ana, bia } = await connectBothPlayers();
    const eventCount = ana.readEvents().length;
    await updateGame({
      gameId,
      mutate: (game) => {
        game.status = "finished";
      },
    });

    await closePlayerConnection(bia);
    await passWaitingTime();
    expect(ana.readEvents()).toHaveLength(eventCount);

    const newBia = await connectPlayer({ gameId, playerIndex: 1 });
    await updateGame({
      gameId,
      mutate: (game) => {
        game.rematchRequestedBy = 0;
      },
    });
    await closePlayerConnection(newBia);
    await passWaitingTime();
    expect(ana.readEvents().at(-1)).toContain("event: player-disconnected");
  });

  it("shortens the game's lifetime once everyone is gone", async () => {
    const { gameId, ana, bia } = await connectBothPlayers();

    await closePlayerConnection(ana);
    await closePlayerConnection(bia);
    await passWaitingTime();

    expect(
      await getRedisClient().ttl(`game:${gameId}:meta`),
    ).toBeLessThanOrEqual(600);
  });
});
