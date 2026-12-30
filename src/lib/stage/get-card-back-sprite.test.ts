import { describe, expect, it } from "vitest";
import { getCardBackSprite } from "./get-card-back-sprite";

describe("getCardBackSprite", () => {
  it("gives each player their own back", () => {
    const players = [{ cardBack: "moon" }, { cardBack: "egg" }] as const;

    expect(getCardBackSprite({ players: [...players], playerIndex: 0 })).toBe(
      "back-moon",
    );
    expect(getCardBackSprite({ players: [...players], playerIndex: 1 })).toBe(
      "back-egg",
    );
  });

  it("recolours only the second player's back when both match", () => {
    const players = [{ cardBack: "ghost" }, { cardBack: "ghost" }] as const;

    expect(getCardBackSprite({ players: [...players], playerIndex: 0 })).toBe(
      "back-ghost",
    );
    expect(getCardBackSprite({ players: [...players], playerIndex: 1 })).toBe(
      "back-ghost-alt",
    );
  });

  it("works while the second seat is empty", () => {
    expect(
      getCardBackSprite({ players: [{ cardBack: "coin" }], playerIndex: 0 }),
    ).toBe("back-coin");
  });
});
