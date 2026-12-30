import { paintFighter } from "../paint-fighter";
import type { FightFrame } from "./fight.types";

export const paintStandoff = ({ painter, fight, time, frame }: FightFrame) => {
  const { fight: ring, isWide } = painter.layout;
  const isLanding = time < 1500;
  const shiver = frame % 2;
  const squash = isLanding ? { scaleX: 1.12, scaleY: 0.78 } : { scaleX: 0.9 };

  paintFighter({
    painter,
    name: isLanding ? fight.rival : `${fight.rival}-act`,
    at: { x: ring.rival.x + shiver, y: ring.rival.y },
    isFlipped: isWide,
    ...squash,
  });
  paintFighter({
    painter,
    name: isLanding ? fight.mine : `${fight.mine}-act`,
    at: { x: ring.mine.x - shiver, y: ring.mine.y },
    isFlipped: !isWide,
    ...squash,
  });
};
