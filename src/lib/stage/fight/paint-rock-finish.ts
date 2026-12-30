import { paintFighter } from "../paint-fighter";
import { getProgress } from "../tween/get-progress";
import { mixPoints } from "../tween/mix-points";
import type { FinishFrame } from "./fight.types";
import { paintDamage } from "./paint-damage";
import { paintDizzyStars } from "./paint-dizzy-stars";
import { paintHit } from "./paint-hit";
import { paintWord } from "./paint-word";

const JUMP_HEIGHT = 74;

export const paintRockFinish = ({
  painter,
  time,
  winnerAt,
  loserAt,
  direction,
  bounce,
  wordX,
}: FinishFrame) => {
  const progress = getProgress({ time, from: 3000, to: 3400 });
  const hasLanded = progress >= 1;
  const isFlipped = direction < 0;
  const flight = mixPoints({
    from: winnerAt,
    to: { x: loserAt.x, y: loserAt.y - 14 },
    progress,
  });

  if (!hasLanded) {
    paintFighter({
      painter,
      name: "scissors",
      at: loserAt,
      isFlipped: !isFlipped,
    });
    paintFighter({
      painter,
      name: "rock-act",
      at: {
        x: flight.x,
        y: flight.y - Math.sin(progress * Math.PI) * JUMP_HEIGHT,
      },
      ground: mixPoints({ from: winnerAt, to: loserAt, progress }).y,
      isFlipped,
    });
    return;
  }

  const squash = time < 3560 ? { scaleX: 1.15, scaleY: 0.76 } : {};
  paintFighter({
    painter,
    name: "scissors-lose",
    at: loserAt,
    scaleX: 1.25,
    scaleY: 0.3,
    isFlipped: !isFlipped,
  });
  paintFighter({
    painter,
    name: "rock-win",
    at: { x: flight.x, y: flight.y - bounce / 2 },
    hasShadow: false,
    ...squash,
  });
  paintHit({
    painter,
    at: { x: loserAt.x, y: loserAt.y - 8 },
    age: time - 3400,
  });
  paintDizzyStars({ painter, at: { x: loserAt.x, y: loserAt.y - 2 }, time });
  const { hits } = painter.images.artStyle;
  if (time < 3820)
    paintWord({ painter, word: `word-${hits.rock}`, x: wordX, y: 156 });
  paintDamage({
    painter,
    digits: ["9", "9", "9"],
    at: { x: loserAt.x, y: loserAt.y - 48 },
    age: time - 3440,
  });
};
