import { paintFighter } from "../paint-fighter";
import { getProgress } from "../tween/get-progress";
import { mixNumbers } from "../tween/mix-numbers";
import type { DrawFrame } from "./fight.types";
import { paintDamage } from "./paint-damage";
import { paintHit } from "./paint-hit";
import { paintWord } from "./paint-word";

const CENTRE = 98;
const FLOOR = 230;

export const paintScissorsDraw = ({
  painter,
  progress,
  time,
  frame,
}: DrawFrame) => {
  const close = getProgress({ time: progress, from: 0, to: 0.22 });
  const isLocked = close >= 1;
  const distance = mixNumbers({ from: 40, to: 19, progress: close });
  const pull = frame % 6 < 3 ? 4 : -4;
  const tug = isLocked && progress < 1 ? pull : 0;
  const isMyStrain = frame % 12 < 6;

  for (const side of [-1, 1]) {
    const isStraining = isLocked && isMyStrain === side < 0;
    paintFighter({
      painter,
      name: isStraining ? "scissors-lose" : "scissors-act",
      at: { x: CENTRE + side * distance + tug, y: FLOOR - 12 * close },
      turn: side * 1.45 * close,
      ground: FLOOR,
      isFlipped: side > 0,
    });
  }
  paintHit({ painter, at: { x: CENTRE, y: FLOOR - 36 }, age: time - 3230 });
  if (isLocked && progress < 0.5)
    paintWord({ painter, word: "word-clink", x: CENTRE, y: 150 });
  if (progress > 0.56 && progress < 0.86)
    paintWord({ painter, word: "word-let-go", x: CENTRE, y: 150 });
  if (isLocked)
    paintDamage({
      painter,
      digits: ["0"],
      at: { x: CENTRE, y: FLOOR - 84 },
      age: time - 3700,
    });
};
