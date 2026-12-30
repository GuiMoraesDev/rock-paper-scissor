import { paintGauge } from "../paint-gauge";
import { paintPanel } from "../paint-panel";
import type { FightFrame } from "./fight.types";
import { measureHealth } from "./measure-health";

const PANEL_WIDTH = 187;
const GAUGE_WIDTH = 161;

export const paintHealth = ({ painter, fight, time }: FightFrame) => {
  const { desk, height, isWide } = painter.layout;
  const { mine, rival } = measureHealth({ time, outcome: fight.outcome });

  if (!isWide) {
    const top = height - 79;
    paintPanel({
      painter,
      at: { x: 4, y: top },
      width: PANEL_WIDTH,
      height: 75,
    });
    paintGauge({
      painter,
      at: { x: 17, y: top + 27 },
      width: GAUGE_WIDTH,
      value: rival,
    });
    paintGauge({
      painter,
      at: { x: 17, y: top + 54 },
      width: GAUGE_WIDTH,
      value: mine,
    });
    return;
  }

  const top = height - 50;
  for (const { left, value } of [
    { left: desk.x - 128, value: mine },
    { left: desk.x + 135, value: rival },
  ]) {
    paintPanel({
      painter,
      at: { x: left, y: top },
      width: PANEL_WIDTH,
      height: 46,
    });
    paintGauge({
      painter,
      at: { x: left + 13, y: top + 28 },
      width: GAUGE_WIDTH,
      value,
    });
  }
};
