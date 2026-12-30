import { describe, expect, it, vi } from "vitest";
import { getGameById } from "@/server/services/game.service";
import { createGame } from "./create.repository";
import { joinGame } from "./join.repository";

vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"));

vi.mock("@/lib/monitoring", () => ({
  log: { info: vi.fn(), error: vi.fn() },
  trackAction: vi.fn(),
}));

describe("joinGame", () => {
  it("persists the joined player with its token id", async () => {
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

    const game = await getGameById({ id: gameId });
    expect(game?.players[1]).toMatchObject({ name: "Bia", id: playerToken });
  });
});
