import { drawSprite } from "../draw-sprite";
import { paintFighter } from "../paint-fighter";
import { getProgress } from "../tween/get-progress";
import { mixPoints } from "../tween/mix-points";
import type { FinishFrame } from "./fight.types";
import { paintDamage } from "./paint-damage";
import { paintDizzyStars } from "./paint-dizzy-stars";
import { paintWord } from "./paint-word";

const JUMP_HEIGHT = 34;

const paintFallingPaper = ({
  painter,
  time,
  loserAt,
  direction,
}: FinishFrame) => {
  const isStruck = time >= 3250;
  const fall = getProgress({ time, from: 3250, to: 3620 });

  paintFighter({
    painter,
    name: isStruck ? "paper-lose" : "paper",
    at: {
      x: loserAt.x + direction * fall * 4,
      y: loserAt.y - Math.sin(fall * Math.PI) * 30 + fall * 4,
    },
    turn: direction * 1.5 * fall,
    ground: loserAt.y,
    isFlipped: direction < 0 && !isStruck,
  });
  if (fall >= 1)
    paintDizzyStars({
      painter,
      at: { x: loserAt.x + direction * 8, y: loserAt.y - 48 },
      time,
    });
  if (isStruck && time < 3420)
    drawSprite({
      painter,
      name: "slash",
      x: loserAt.x - 32,
      y: loserAt.y - 58,
    });
};

export const paintKnockDown = (finish: FinishFrame) => {
  const { painter, time, winnerAt, loserAt, direction, bounce, wordX } = finish;
  const { hits } = painter.images.artStyle;
  const dash = getProgress({ time, from: 3050, to: 3250 });
  const retreat = getProgress({ time, from: 3420, to: 3720 });
  const isStruck = dash >= 1;
  const isBack = retreat >= 1;
  const near = { x: loserAt.x - direction * 22, y: loserAt.y - 4 };
  const ground = isStruck
    ? mixPoints({ from: near, to: winnerAt, progress: retreat })
    : mixPoints({ from: winnerAt, to: near, progress: dash });
  const lift =
    Math.sin(retreat * Math.PI) * JUMP_HEIGHT + (isBack ? bounce : 0);

  paintFallingPaper(finish);
  paintFighter({
    painter,
    name: isBack ? "scissors-win" : "scissors-act",
    at: { x: ground.x, y: ground.y - lift },
    turn: isStruck ? 0 : direction * 0.3,
    ground: ground.y,
    isFlipped: direction < 0,
  });
  if (isStruck && time < 3640)
    paintWord({ painter, word: `word-${hits.scissors}`, x: wordX, y: 146 });
  paintDamage({
    painter,
    digits: ["5", "0", "5"],
    at: { x: loserAt.x, y: loserAt.y - 58 },
    age: time - 3280,
  });
};
