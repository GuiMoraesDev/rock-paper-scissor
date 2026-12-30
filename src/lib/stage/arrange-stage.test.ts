import { describe, expect, it } from "vitest";
import { arrangeStage } from "./arrange-stage";

const HALF_ACTOR = 36;

describe("arrangeStage", () => {
  it.each([336, 422, 433])("keeps the cast on a phone %i tall", (height) => {
    const { cast } = arrangeStage({ isWide: false, width: 195, height });

    for (const { x, y } of Object.values(cast)) {
      expect(x).toBeGreaterThanOrEqual(HALF_ACTOR);
      expect(x).toBeLessThanOrEqual(195 - HALF_ACTOR);
      expect(y).toBeLessThan(height);
    }
  });

  it("keeps the phone world anchored to the foot of the home screen", () => {
    const { world } = arrangeStage({ isWide: false, width: 195, height: 336 });

    expect(world.home.y).toBe(-86);
    expect(world.match.y).toBe(0);
  });

  it("seats me on the left and the rival on the right when wide", () => {
    const { mySeat, rivalSeat, host } = arrangeStage({
      isWide: true,
      width: 480,
      height: 300,
    });

    expect(mySeat).toEqual({ x: 75, y: 127 });
    expect(rivalSeat).toEqual({ x: 405, y: 127 });
    expect(host.x).toBe(240);
  });
});
