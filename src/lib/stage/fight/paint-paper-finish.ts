import { paintFighter } from "../paint-fighter";
import { getProgress } from "../tween/get-progress";
import { mixPoints } from "../tween/mix-points";
import type { FinishFrame } from "./fight.types";
import { paintDamage } from "./paint-damage";
import { paintHit } from "./paint-hit";
import { paintWord } from "./paint-word";

const JUMP_HEIGHT = 56;

export const paintPaperFinish = ({
  painter,
  time,
  frame,
  winnerAt,
  loserAt,
  direction,
  bounce,
  wordX,
}: FinishFrame) => {
  const progress = getProgress({ time, from: 3000, to: 3350 });
  const isFlipped = direction < 0;

  if (progress < 1) {
    const ground = mixPoints({ from: winnerAt, to: loserAt, progress });
    paintFighter({ painter, name: "rock", at: loserAt, isFlipped });
    paintFighter({
      painter,
      name: "paper-act",
      at: {
        x: ground.x,
        y: ground.y - Math.sin(progress * Math.PI) * JUMP_HEIGHT,
      },
      turn: direction * progress * Math.PI * 2,
      ground: ground.y,
      isFlipped,
    });
    return;
  }

  const squash = time < 3440 ? { scaleX: 1.12, scaleY: 0.8 } : {};
  const struggle = time < 3550 ? (frame % 2) * 2 : 0;
  paintFighter({
    painter,
    name: "rock-wrapped",
    at: { x: loserAt.x + struggle, y: loserAt.y - bounce },
    ground: loserAt.y,
    ...squash,
  });
  paintHit({
    painter,
    at: { x: loserAt.x, y: loserAt.y - 24 },
    age: time - 3350,
  });
  const { hits } = painter.images.artStyle;
  if (time < 3760)
    paintWord({ painter, word: `word-${hits.paper}`, x: wordX, y: 156 });
  paintDamage({
    painter,
    digits: ["1"],
    at: { x: loserAt.x, y: loserAt.y - 54 },
    age: time - 3480,
  });
};
