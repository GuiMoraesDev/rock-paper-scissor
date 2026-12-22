import { beforeEach, describe, expect, it, vi } from "vitest";

const redisConstructor = vi.fn();

vi.mock("ioredis", () => ({
  Redis: class {
    constructor(...args: unknown[]) {
      redisConstructor(...args);
    }
  },
}));

describe("getRedisClient", () => {
  beforeEach(() => {
    vi.resetModules();
    redisConstructor.mockClear();
    delete (globalThis as { __redis?: unknown }).__redis;
  });

  it("reuses one connection across module reloads", async () => {
    const first = await import("./client");
    const client = first.getRedisClient();

    vi.resetModules();
    const second = await import("./client");

    expect(second.getRedisClient()).toBe(client);
    expect(redisConstructor).toHaveBeenCalledTimes(1);
  });

  it("connects to REDIS_URL", async () => {
    vi.stubEnv("REDIS_URL", "redis://example:6380");
    const { getRedisClient } = await import("./client");

    getRedisClient();

    expect(redisConstructor).toHaveBeenCalledWith(
      "redis://example:6380",
      expect.any(Object),
    );
    vi.unstubAllEnvs();
  });
});
