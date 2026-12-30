import type { Move } from "@/@types/game.types";
import type { Fight, Painter, SpriteName } from "../stage.types";
import { getNoise } from "../tween/get-noise";
import { getProgress } from "../tween/get-progress";
import type { DrawFrame, FightFrame, FinishFrame } from "./fight.types";
import { getFightLength } from "./get-fight-length";
import { paintBrawl } from "./paint-brawl";
import { paintFlip } from "./paint-flip";
import { paintHeadbuttDraw } from "./paint-headbutt-draw";
import { paintHealth } from "./paint-health";
import { paintKnockDown } from "./paint-knock-down";
import { paintLeap } from "./paint-leap";
import { paintOrbs } from "./paint-orbs";
import { paintPaperDraw } from "./paint-paper-draw";
import { paintPaperFinish } from "./paint-paper-finish";
import { paintRockFinish } from "./paint-rock-finish";
import { paintScissorsDraw } from "./paint-scissors-draw";
import { paintScissorsFinish } from "./paint-scissors-finish";
import { paintStandoff } from "./paint-standoff";

const STEP_MS = 1000 / 12;
const RING_CENTRE = 98;

const FINISHES: Record<Move, (finish: FinishFrame) => void> = {
  rock: paintRockFinish,
  paper: paintPaperFinish,
  scissors: paintScissorsFinish,
};

const DRAWS: Record<Move, (draw: DrawFrame) => void> = {
  rock: paintHeadbuttDraw,
  paper: paintPaperDraw,
  scissors: paintScissorsDraw,
};

const paintEnding = (fightFrame: FightFrame) => {
  const { painter, fight, time, frame, isOver } = fightFrame;
  const { mine, rival } = painter.layout.fight;
  const { hasBlades, hasOrbs } = painter.images.artStyle;

  if (fight.outcome === "draw") {
    const isHeadbutt = fight.mine === "scissors" && !hasBlades;
    const paintDraw = isHeadbutt ? paintHeadbuttDraw : DRAWS[fight.mine];
    return paintDraw({
      ...fightFrame,
      move: fight.mine,
      progress: getProgress({ time, from: 2900, to: 4400 }),
    });
  }

  const hasWon = fight.outcome === "win";
  const loserAt = hasWon ? rival : mine;
  const winnerAt = hasWon ? mine : rival;
  const isBouncing = isOver && !painter.isStill && frame % 6 >= 3;

  const winner = hasWon ? fight.mine : fight.rival;
  const isKnockDown = winner === "scissors" && !hasBlades;
  const paintFinish = isKnockDown ? paintKnockDown : FINISHES[winner];
  const finish = {
    ...fightFrame,
    winnerAt,
    loserAt,
    direction: Math.sign(loserAt.x - winnerAt.x),
    bounce: isBouncing ? 4 : 0,
    wordX: loserAt.x < RING_CENTRE ? 140 : 56,
  };
  paintFinish(finish);
  if (hasOrbs) paintOrbs(finish);
};

const paintBeat = (fightFrame: FightFrame) => {
  const { time } = fightFrame;

  if (time <= 1000) return;
  if (time < 1400) return paintLeap(fightFrame);
  if (time < 1800) return paintStandoff(fightFrame);
  if (time < 2900) return paintBrawl(fightFrame);
  return paintEnding(fightFrame);
};

const dimScene = ({ painter, fight, time }: FightFrame) => {
  const { context, layout } = painter;
  const length = getFightLength(fight);
  const fadeIn = getProgress({ time, from: 2850, to: 3050 });
  const fadeOut = getProgress({ time, from: length - 250, to: length });

  context.fillStyle = `rgba(20, 16, 52, ${0.42 * fadeIn * (1 - fadeOut)})`;
  context.fillRect(0, 0, layout.width, layout.height);
};

const shakeRing = ({ painter, time, frame }: FightFrame) => {
  const isBrawling = time > 1800 && time < 2900;
  if (!isBrawling || frame % 2 === 0) return;

  painter.context.translate(
    Math.round(getNoise({ seed: frame }) * 2 - 1),
    Math.round(getNoise({ seed: frame + 9 }) * 2 - 1),
  );
};

type PaintFightParams = {
  painter: Painter;
  fight: Fight;
  elapsed: number;
  myBack: SpriteName;
  rivalBack: SpriteName;
};

export const paintFight = ({
  painter,
  fight,
  elapsed,
  myBack,
  rivalBack,
}: PaintFightParams) => {
  const { context, layout, isStill } = painter;
  const length = getFightLength(fight);
  const frame = isStill
    ? Math.ceil(length / STEP_MS)
    : Math.floor(elapsed / STEP_MS);
  const time = frame * STEP_MS;
  const isOver = time >= length;
  const fightFrame = { painter, fight, time, frame, isOver };

  dimScene(fightFrame);
  context.save();
  shakeRing(fightFrame);
  paintFlip({
    painter,
    back: rivalBack,
    move: fight.rival,
    at: layout.rivalSeat,
    time,
  });
  paintFlip({ painter, back: myBack, move: fight.mine, at: layout.slot, time });
  context.translate(layout.fight.origin.x, layout.fight.origin.y);
  paintBeat(fightFrame);
  context.restore();
  if (!isOver) paintHealth(fightFrame);
};
