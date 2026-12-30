import { paintFighter } from "../paint-fighter";
import type { FightFrame } from "./fight.types";
import { paintShots } from "./paint-shots";

export const paintStandoff = (fightFrame: FightFrame) => {
  const { painter, fight, time, frame } = fightFrame;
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
  if (painter.images.artStyle.hasOrbs) paintShots(fightFrame);
};
