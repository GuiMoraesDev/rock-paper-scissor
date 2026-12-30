import { drawCentredSprite } from "../draw-centred-sprite";
import { getProgress } from "../tween/get-progress";
import type { FinishFrame } from "./fight.types";

const ORBS = 8;

export const paintOrbs = ({ painter, time, loserAt }: FinishFrame) => {
  const burst = getProgress({ time, from: 3400, to: 4000 });
  if (burst <= 0 || burst >= 1) return;

  const radius = 22 + burst * 50;
  for (let orb = 0; orb < ORBS; orb++) {
    const angle = (orb * Math.PI * 2) / ORBS;
    drawCentredSprite({
      painter,
      name: "orb",
      at: {
        x: loserAt.x + Math.cos(angle) * radius,
        y: loserAt.y - 26 + Math.sin(angle) * radius,
      },
    });
  }
};
