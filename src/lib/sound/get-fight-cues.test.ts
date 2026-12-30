import { describe, expect, it } from "vitest";
import { getFightCues } from "./get-fight-cues";

describe("getFightCues", () => {
  it.each([
    { mine: "rock", rival: "scissors", outcome: "win", last: "splat" },
    { mine: "rock", rival: "paper", outcome: "lose", last: "wrap" },
    { mine: "paper", rival: "paper", outcome: "draw", last: "slap" },
  ] as const)("ends $mine against $rival with $last", ({ last, ...fight }) => {
    expect(getFightCues(fight).at(-1)?.[1]).toBe(last);
  });
});
