import { paintFighter } from "../paint-fighter";
import type { DrawFrame } from "./fight.types";
import { paintDamage } from "./paint-damage";
import { paintHit } from "./paint-hit";
import { paintWord } from "./paint-word";

const CENTRE = 98;
const FLOOR = 230;
const SLAP_LENGTH = 167;

const paintSlaps = ({ painter, progress }: DrawFrame) => {
  const beat = progress * 9;
  const isMyTurn = Math.floor(beat) % 2 === 1;
  const age = (beat % 1) * SLAP_LENGTH;
  const turn = isMyTurn ? 0.2 : -0.2;

  paintFighter({
    painter,
    name: isMyTurn ? "paper-act" : "paper-lose",
    at: { x: isMyTurn ? 78 : 70, y: FLOOR },
    turn,
  });
  paintFighter({
    painter,
    name: isMyTurn ? "paper-lose" : "paper-act",
    at: { x: isMyTurn ? 126 : 118, y: FLOOR },
    turn,
    isFlipped: true,
  });
  if (!isMyTurn) return;

  paintHit({ painter, at: { x: 118, y: FLOOR - 38 }, age });
  paintWord({ painter, word: "word-slap", x: CENTRE, y: 142 });
  paintDamage({ painter, digits: ["1"], at: { x: 138, y: FLOOR - 90 }, age });
};

export const paintPaperDraw = (draw: DrawFrame) => {
  const { painter, progress, frame } = draw;
  if (progress < 0.6) return paintSlaps(draw);

  const shiver = progress < 0.74 ? frame % 2 : 0;
  paintFighter({
    painter,
    name: "paper-bandaged",
    at: { x: 62 - shiver, y: FLOOR },
  });
  paintFighter({
    painter,
    name: "paper-bandaged",
    at: { x: 134 + shiver, y: FLOOR },
    isFlipped: true,
  });
  if (progress < 0.86)
    paintWord({ painter, word: "word-ow-ow", x: CENTRE, y: 142 });
};
