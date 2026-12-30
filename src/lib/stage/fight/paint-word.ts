import sprites from "@/constants/sprites.json";
import { drawSprite } from "../draw-sprite";
import type { Painter, SpriteName } from "../stage.types";

const MARGIN = 2;

export type FightWord = Extract<SpriteName, `word-${string}`>;

type PaintWordParams = {
  painter: Painter;
  word: FightWord;
  x: number;
  y: number;
  originX?: number;
};

export const paintWord = ({
  painter,
  word,
  x,
  y,
  originX = painter.layout.fight.origin.x,
}: PaintWordParams) => {
  const { layout } = painter;
  const [, , width] = sprites.classic[word];
  const left = Math.max(
    MARGIN - originX,
    Math.min(layout.width - originX - MARGIN - width, x - width / 2),
  );

  drawSprite({ painter, name: word, x: left, y });
};
