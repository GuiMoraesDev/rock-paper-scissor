import { describe, expect, it } from "vitest";
import {
  deserializePlayerMeta,
  serializePlayerMeta,
} from "./player-meta.serializer";

describe("player meta serializer", () => {
  it("round-trips playerIndex 0", () => {
    const meta = { gameId: "ABC123", playerIndex: 0, role: "OWNER" } as const;

    expect(deserializePlayerMeta(serializePlayerMeta({ meta }))).toEqual(meta);
  });

  it("returns null when the hash is empty", () => {
    expect(deserializePlayerMeta({})).toBeNull();
  });
});
