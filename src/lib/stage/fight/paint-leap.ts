import type { StagePoint } from "../arrange-stage";
import { paintFighter } from "../paint-fighter";
import { getProgress } from "../tween/get-progress";
import { mixPoints } from "../tween/mix-points";
import type { FightFrame } from "./fight.types";
import { paintSparkles } from "./paint-sparkles";

const FULL_TURN = Math.PI * 2;
const JUMP_HEIGHT = 44;

export const paintLeap = ({ painter, fight, time }: FightFrame) => {
  const { origin, mine, rival } = painter.layout.fight;
  const { slot, rivalSeat, isWide } = painter.layout;
  const progress = getProgress({ time, from: 1000, to: 1400 });
  const lift = Math.sin(progress * Math.PI) * JUMP_HEIGHT;

  const moveToRing = ({ x, y }: StagePoint) => ({
    x: x - origin.x,
    y: y - origin.y,
  });
  const leaps = [
    {
      move: fight.rival,
      from: moveToRing(rivalSeat),
      to: rival,
      spin: -1,
      isFlipped: isWide,
    },
    {
      move: fight.mine,
      from: moveToRing(slot),
      to: mine,
      spin: 1,
      isFlipped: !isWide,
    },
  ];

  for (const { from } of leaps) paintSparkles({ painter, at: from, progress });
  for (const { move, from, to, spin, isFlipped } of leaps) {
    const ground = mixPoints({
      from: { x: from.x, y: from.y + 30 },
      to,
      progress,
    });
    paintFighter({
      painter,
      name: move,
      at: { x: ground.x, y: ground.y - lift },
      turn: spin * progress * FULL_TURN,
      ground: ground.y,
      isFlipped,
    });
  }
};
