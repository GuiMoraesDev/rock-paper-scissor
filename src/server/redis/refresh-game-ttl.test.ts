import { describe, expect, it, vi } from "vitest";
import { refreshGameTTL } from "./refresh-game-ttl";

const transaction = { expire: vi.fn(), exec: vi.fn() };
const client = {
  smembers: vi.fn(async () => ["t1", "t2"]),
  ttl: vi.fn(async () => 3600),
  multi: vi.fn(() => transaction),
};
transaction.expire.mockReturnValue(transaction);

vi.mock("./client", () => ({ getRedisClient: () => client }));

describe("refreshGameTTL", () => {
  it("expires every game and token key in one transaction", async () => {
    await refreshGameTTL({ gameId: "ABC123", ttlSeconds: 300 });

    expect(client.smembers).toHaveBeenCalledWith("game:ABC123:tokens");
    expect(client.multi).toHaveBeenCalledTimes(1);
    expect(transaction.expire.mock.calls).toEqual([
      ["game:ABC123:meta", 300],
      ["game:ABC123:players", 300],
      ["game:ABC123:rounds", 300],
      ["game:ABC123:tokens", 300],
      ["token:t1", 300],
      ["token:t2", 300],
    ]);
    expect(transaction.exec).toHaveBeenCalledTimes(1);
  });

  it("never extends a game past its remaining lifetime", async () => {
    client.ttl.mockResolvedValueOnce(100);
    transaction.expire.mockClear();

    await refreshGameTTL({ gameId: "ABC123", ttlSeconds: 600 });

    expect(client.ttl).toHaveBeenCalledWith("game:ABC123:meta");
    expect(
      transaction.expire.mock.calls.every(([, seconds]) => seconds === 100),
    ).toBe(true);
  });
});
