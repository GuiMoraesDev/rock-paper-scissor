import { describe, expect, it } from "vitest";
import { getFightLength } from "./get-fight-length";
import { measureHealth } from "./measure-health";

describe("measureHealth", () => {
  it("starts full for both", () => {
    expect(measureHealth({ time: 0, outcome: "win" })).toEqual({
      mine: 1,
      rival: 1,
    });
  });

  it.each([
    { outcome: "win", mine: 0.6, rival: 0 },
    { outcome: "lose", mine: 0, rival: 0.6 },
    { outcome: "draw", mine: 0.15, rival: 0.15 },
  ] as const)("ends right for a $outcome", ({ outcome, mine, rival }) => {
    const health = measureHealth({
      time: getFightLength({ outcome }),
      outcome,
    });

    expect(health.mine).toBeCloseTo(mine);
    expect(health.rival).toBeCloseTo(rival);
  });
});
