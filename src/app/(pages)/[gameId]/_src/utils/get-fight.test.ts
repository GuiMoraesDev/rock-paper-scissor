import { describe, expect, it } from "vitest";
import { getFight } from "./get-fight";

const roundResult = {
  round: 1,
  moves: ["rock", "scissors"],
  winner: "player1",
} as const;

describe("getFight", () => {
  it("shows each player their own side", () => {
    const shared = {
      ...roundResult,
      moves: [...roundResult.moves] as ["rock", "scissors"],
    };

    expect(getFight({ roundResult: shared, playerIndex: 0 })).toEqual({
      mine: "rock",
      rival: "scissors",
      outcome: "win",
    });
    expect(getFight({ roundResult: shared, playerIndex: 1 })).toEqual({
      mine: "scissors",
      rival: "rock",
      outcome: "lose",
    });
  });

  it("keeps a draw a draw for both", () => {
    const draw = {
      round: 1,
      moves: ["paper", "paper"],
      winner: "draw",
    } as never;

    expect(getFight({ roundResult: draw, playerIndex: 1 }).outcome).toBe(
      "draw",
    );
  });
});
