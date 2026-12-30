import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REACTION_COOLDOWN_MS } from "@/constants/reactions.constants";
import { claimReaction } from "./reaction.repository";

vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("claimReaction", () => {
  it("lets each player react once per cooldown", async () => {
    const player = { gameId: "ABC234", playerIndex: 0 };

    const attempts = await Promise.allSettled([
      claimReaction(player),
      claimReaction(player),
    ]);

    expect(attempts[0].status).toBe("fulfilled");
    expect(attempts[1]).toMatchObject({ reason: { status: 429 } });
    await expect(
      claimReaction({ ...player, playerIndex: 1 }),
    ).resolves.toBeUndefined();

    vi.setSystemTime(Date.now() + REACTION_COOLDOWN_MS + 1);
    await expect(claimReaction(player)).resolves.toBeUndefined();
  });
});
