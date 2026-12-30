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

const settleRedis = async () => {
  for (let i = 0; i < 20; i++)
    await new Promise((resolve) => setImmediate(resolve));
};

type ServerInstance = {
  openPlayerConnection: typeof openPlayerConnection;
  closePlayerConnection: typeof closePlayerConnection;
};

const startServerInstance = (): Promise<ServerInstance> => {
  vi.resetModules();
  return import("./connection.repository");
};

type ConnectPlayerParams = {
  gameId: string;
  playerIndex: number;
  server?: ServerInstance;
};

const connectPlayer = async ({
  gameId,
  playerIndex,
  server = { openPlayerConnection, closePlayerConnection },
}: ConnectPlayerParams) => {
  const token = (await findTokenByGameAndPlayer({ gameId, playerIndex })) ?? "";
  const enqueue = vi.fn();
  const player = {
    gameId,
    token,
    connectionId: crypto.randomUUID(),
    playerIndex,
    controller: { enqueue } as unknown as SSEController,
  };
  await server.openPlayerConnection(player);
  await settleRedis();

  return {
    ...player,
    drop: async () => {
      void server.closePlayerConnection(player);
      await settleRedis();
    },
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

const passWaitingTime = async () => {
  await vi.advanceTimersByTimeAsync(30_000);
  await settleRedis();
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

    await bia.drop();
    await passWaitingTime();
    await ana.drop();

    expect(ana.readEvents().join()).not.toMatch(
      /event: player-(reconnecting|disconnected)/,
    );
    expect(newBia.readEvents().at(-1)).toContain("event: player-reconnecting");
  });

  it("resumes when the player returns within 30 seconds", async () => {
    const { gameId, ana, bia } = await connectBothPlayers();

    await bia.drop();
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

    await bia.drop();
    await passWaitingTime();

    expect(ana.readEvents().at(-1)).toBe(
      'event: player-disconnected\ndata: {"playerName":"Bia"}\n\n',
    );
  });

  it("does not wait for a player whose token was revoked", async () => {
    const { gameId, ana, bia } = await connectBothPlayers();
    const eventCount = ana.readEvents().length;

    await deletePlayerToken({ gameId, token: bia.token });
    await bia.drop();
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

    await bia.drop();
    await passWaitingTime();
    expect(ana.readEvents()).toHaveLength(eventCount);

    const newBia = await connectPlayer({ gameId, playerIndex: 1 });
    await updateGame({
      gameId,
      mutate: (game) => {
        game.rematchRequestedBy = 0;
      },
    });
    await newBia.drop();
    await passWaitingTime();
    expect(ana.readEvents().at(-1)).toContain("event: player-disconnected");
  });

  it("shortens the game's lifetime once everyone is gone", async () => {
    const { gameId, ana, bia } = await connectBothPlayers();

    await ana.drop();
    await bia.drop();
    await passWaitingTime();

    expect(
      await getRedisClient().ttl(`game:${gameId}:meta`),
    ).toBeLessThanOrEqual(600);
  });

  it("reaches a player connected to another server instance", async () => {
    const gameId = await startTwoPlayerGame({ rounds: 3 });
    const ana = await connectPlayer({ gameId, playerIndex: 0 });
    const server = await startServerInstance();
    await connectPlayer({ gameId, playerIndex: 1, server });

    expect(ana.readEvents().at(-1)).toContain("event: player-reconnected");
  });

  it("keeps a player who returns through another server instance", async () => {
    const { gameId, ana, bia } = await connectBothPlayers();
    const server = await startServerInstance();

    await bia.drop();
    const newBia = await connectPlayer({ gameId, playerIndex: 1, server });
    await passWaitingTime();
    expect(ana.readEvents().at(-1)).toContain("event: player-reconnected");

    await newBia.drop();
    await passWaitingTime();
    expect(ana.readEvents().at(-1)).toContain("event: player-disconnected");
  });
});
