import { drawCentredSprite } from "../draw-centred-sprite";
import { paintFighter } from "../paint-fighter";
import { paintShadow } from "../paint-shadow";
import { getNoise } from "../tween/get-noise";
import { getProgress } from "../tween/get-progress";
import { mixPoints } from "../tween/mix-points";
import type { FightFrame } from "./fight.types";
import { paintHit } from "./paint-hit";
import { paintWord } from "./paint-word";

const MIDDLE = { x: 98, y: 230 };
const PUFFS = 18;
const STARS = 4;
const BEATS = [
  { word: "word-bonk", x: 40, y: 150 },
  { word: "word-flap", x: 150, y: 166 },
  { word: "word-oof", x: 60, y: 252 },
] as const;

const paintCharge = ({ painter, fight, time }: FightFrame) => {
  const { fight: ring, isWide } = painter.layout;
  const progress = getProgress({ time, from: 1800, to: 2000 }) * 0.75;

  paintFighter({
    painter,
    name: `${fight.rival}-act`,
    at: mixPoints({ from: ring.rival, to: MIDDLE, progress }),
    isFlipped: isWide,
  });
  paintFighter({
    painter,
    name: `${fight.mine}-act`,
    at: mixPoints({ from: ring.mine, to: MIDDLE, progress }),
    isFlipped: !isWide,
  });
};

const paintPeekingHead = ({ painter, fight, frame }: FightFrame) => {
  const side = frame % 6 < 3 ? -1 : 1;
  const reach = frame % 3;
  const move = side < 0 ? fight.rival : fight.mine;

  paintFighter({
    painter,
    name: frame % 4 < 2 ? `${move}-act` : `${move}-lose`,
    at: {
      x: MIDDLE.x + side * (28 + reach * 3),
      y: MIDDLE.y - 14 - reach * 6,
    },
    turn: side * 0.5,
    isFlipped: side > 0,
    hasShadow: false,
  });
};

const paintDust = ({ painter, frame }: FightFrame) => {
  for (let index = 0; index < PUFFS; index++) {
    const angle = index * 0.52 + getNoise({ seed: index + frame }) * 0.5;
    const radius = index < 6 ? 12 : 27;
    drawCentredSprite({
      painter,
      name: "puff",
      at: {
        x: MIDDLE.x + Math.cos(angle) * radius * 1.25,
        y: MIDDLE.y - 20 + Math.sin(angle) * radius * 0.72,
      },
    });
  }
  for (let index = 0; index < STARS; index++) {
    const angle = getNoise({ seed: frame * 5 + index }) * Math.PI * 2;
    drawCentredSprite({
      painter,
      name: "star",
      at: {
        x: MIDDLE.x + Math.cos(angle) * 58,
        y: MIDDLE.y - 22 + Math.sin(angle) * 38,
      },
    });
  }
};

export const paintBrawl = (fightFrame: FightFrame) => {
  const { painter, time, frame } = fightFrame;
  if (time < 2000) return paintCharge(fightFrame);

  const beatIndex = Math.floor(frame / 4) % BEATS.length;
  const { word, x, y } = BEATS[beatIndex];

  paintShadow({ painter, x: MIDDLE.x, y: MIDDLE.y + 4, width: 100 });
  paintPeekingHead(fightFrame);
  paintDust(fightFrame);
  if (frame % 4 < 2)
    paintHit({
      painter,
      at: {
        x: MIDDLE.x + (beatIndex - 1) * 26,
        y: MIDDLE.y - 30 + beatIndex * 8,
      },
      age: frame % 4 ? 100 : 0,
    });
  paintWord({ painter, word, x, y });
};
