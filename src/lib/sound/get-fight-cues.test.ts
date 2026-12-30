import { describe, expect, it } from "vitest";
import { ART_STYLES } from "@/constants/art-styles.constants";
import { getFightCues } from "./get-fight-cues";

describe("getFightCues", () => {
  it.each([
    {
      style: 0,
      mine: "rock",
      rival: "scissors",
      outcome: "win",
      last: "splat",
    },
    { style: 0, mine: "rock", rival: "paper", outcome: "lose", last: "wrap" },
    {
      style: 0,
      mine: "scissors",
      rival: "scissors",
      outcome: "draw",
      last: "clink",
    },
    {
      style: 1,
      mine: "scissors",
      rival: "scissors",
      outcome: "draw",
      last: "land",
    },
    {
      style: 3,
      mine: "scissors",
      rival: "paper",
      outcome: "win",
      last: "slice",
    },
  ] as const)("ends $mine against $rival with $last in style $style", ({
    last,
    style,
    ...fight
  }) => {
    const cues = getFightCues({ fight, artStyle: ART_STYLES[style] });
    expect(cues.at(-1)?.[1]).toBe(last);
  });
});
