import { paintFighter } from "../paint-fighter";
import { getProgress } from "../tween/get-progress";
import { mixNumbers } from "../tween/mix-numbers";
import type { DrawFrame } from "./fight.types";
import { paintDamage } from "./paint-damage";
import { paintDizzyStars } from "./paint-dizzy-stars";
import { paintHit } from "./paint-hit";
import { paintWord } from "./paint-word";

const CENTRE = 98;
const FLOOR = 230;
const SIDES = [-1, 1];

const paintRun = ({ painter, move, progress }: DrawFrame) => {
  const windUp = getProgress({ time: progress, from: 0, to: 0.2 });
  const run = getProgress({ time: progress, from: 0.26, to: 0.38 });
  const start = mixNumbers({ from: 30, to: 52, progress: windUp });
  const distance = mixNumbers({ from: start, to: 21, progress: run });
  const lean = run > 0 ? 0.2 : -0.1 * windUp;

  for (const side of SIDES)
    paintFighter({
      painter,
      name: run > 0 ? `${move}-act` : move,
      at: { x: CENTRE + side * distance, y: FLOOR },
      turn: -side * lean,
      isFlipped: side > 0,
    });
};

const paintFall = ({ painter, move, progress, time }: DrawFrame) => {
  const fall = getProgress({ time: progress, from: 0.42, to: 0.68 });
  const distance = mixNumbers({ from: 22, to: 45, progress: fall });
  const lift = Math.sin(fall * Math.PI) * 28;

  for (const side of SIDES) {
    paintFighter({
      painter,
      name: `${move}-lose`,
      at: { x: CENTRE + side * distance, y: FLOOR - lift + fall * 4 },
      turn: side * 1.57 * fall,
      ground: FLOOR,
      isFlipped: side > 0,
    });
    if (fall >= 1)
      paintDizzyStars({
        painter,
        at: { x: CENTRE + side * 48, y: FLOOR - 52 },
        time,
      });
  }
};

export const paintHeadbuttDraw = (draw: DrawFrame) => {
  const { painter, progress, time } = draw;

  if (progress <= 0.42) paintRun(draw);
  else paintFall(draw);
  paintHit({ painter, at: { x: CENTRE, y: FLOOR - 30 }, age: time - 3480 });
  if (progress > 0.39 && progress < 0.66)
    paintWord({ painter, word: "word-bonk", x: CENTRE, y: 140 });
  for (const side of SIDES)
    paintDamage({
      painter,
      digits: ["9", "9"],
      at: { x: CENTRE + side * 64, y: FLOOR - 58 },
      age: time - 3560,
    });
};
