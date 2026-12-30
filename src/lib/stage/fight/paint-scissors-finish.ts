import { drawSprite } from "../draw-sprite";
import { paintFighter } from "../paint-fighter";
import { paintShadow } from "../paint-shadow";
import { getNoise } from "../tween/get-noise";
import { getProgress } from "../tween/get-progress";
import { mixPoints } from "../tween/mix-points";
import type { FinishFrame } from "./fight.types";
import { paintDamage } from "./paint-damage";
import { paintWord } from "./paint-word";

const CUT_HEIGHT = 42;
const JUMP_HEIGHT = 38;
const SCRAPS = 9;

const paintCutPaper = ({ painter, time, loserAt, direction }: FinishFrame) => {
  const { context, images } = painter;
  const [left, top, width, height] = images.frames["paper-lose"];
  const fall = getProgress({ time, from: 3300, to: 3650 });
  const legsHeight = height - CUT_HEIGHT;

  paintShadow({ painter, ...loserAt, width: 40 });
  context.drawImage(
    images.sprites,
    left,
    top + CUT_HEIGHT,
    width,
    legsHeight,
    Math.round(loserAt.x - width / 2),
    Math.round(loserAt.y - 68 + CUT_HEIGHT),
    width,
    legsHeight,
  );
  context.save();
  context.translate(
    Math.round(loserAt.x + direction * fall * 7),
    Math.round(loserAt.y - 26 - Math.sin(fall * Math.PI) * 18 + fall * 3),
  );
  context.rotate(direction * fall * 0.5);
  context.drawImage(
    images.sprites,
    left,
    top,
    width,
    CUT_HEIGHT,
    -width / 2,
    -CUT_HEIGHT,
    width,
    CUT_HEIGHT,
  );
  context.restore();

  if (time >= 3900) return;
  for (let index = 0; index < SCRAPS; index++) {
    const spread = (getNoise({ seed: index }) - 0.5) * 76 * fall;
    const rise = Math.sin(fall * 3.1) * 28 * getNoise({ seed: index + 4 });
    context.fillStyle = index % 2 ? "#fdf8ea" : "#b4aac8";
    context.fillRect(
      Math.round(loserAt.x + spread),
      Math.round(loserAt.y - 34 - rise + fall * 28),
      3,
      2,
    );
  }
};

export const paintScissorsFinish = (finish: FinishFrame) => {
  const { painter, time, frame, winnerAt, loserAt, direction, bounce, wordX } =
    finish;
  const dash = getProgress({ time, from: 3050, to: 3250 });
  const retreat = getProgress({ time, from: 3420, to: 3720 });
  const isCut = dash >= 1;
  const isBack = retreat >= 1;
  const isFlipped = direction < 0;
  const past = { x: loserAt.x + direction * 14, y: loserAt.y - 6 };

  if (isCut) paintCutPaper(finish);
  else
    paintFighter({
      painter,
      name: "paper",
      at: loserAt,
      turn: frame % 2 ? 0.06 : -0.06,
      isFlipped,
    });

  if (isCut && time < 3420)
    drawSprite({
      painter,
      name: "slash",
      x: loserAt.x - 32,
      y: loserAt.y - 58,
    });

  const ground = isCut
    ? mixPoints({ from: past, to: winnerAt, progress: retreat })
    : mixPoints({ from: winnerAt, to: past, progress: dash });
  const lift =
    Math.sin(retreat * Math.PI) * JUMP_HEIGHT + (isBack ? bounce : 0);
  const strikePose = isCut ? "scissors" : "scissors-act";

  paintFighter({
    painter,
    name: isBack ? "scissors-win" : strikePose,
    at: { x: ground.x, y: ground.y - lift },
    turn: isCut ? 0 : direction * 0.5,
    ground: ground.y,
    isFlipped,
  });
  if (isCut && time < 3600)
    paintWord({
      painter,
      word: `word-${painter.images.artStyle.hits.scissors}`,
      x: wordX,
      y: 156,
    });
  paintDamage({
    painter,
    digits: ["5", "0", "5"],
    at: { x: loserAt.x, y: loserAt.y - 52 },
    age: time - 3280,
  });
};
