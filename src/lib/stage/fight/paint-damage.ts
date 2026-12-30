import sprites from "@/constants/sprites.json";
import type { StagePoint } from "../arrange-stage";
import { drawSprite } from "../draw-sprite";
import type { Painter } from "../stage.types";

const DIGIT_WIDTH = 12;
const DIGIT_DELAY = 70;
const VISIBLE_FOR = 1000;

type MeasureHopParams = { age: number };

const measureHop = ({ age }: MeasureHopParams) => {
  if (age < 260) return Math.sin((age / 260) * Math.PI) * 18;
  if (age < 400) return Math.sin(((age - 260) / 140) * Math.PI) * 5;
  return 0;
};

type Digit = "0" | "1" | "5" | "9";

type PaintDamageParams = {
  painter: Painter;
  digits: Digit[];
  at: StagePoint;
  age: number;
};

export const paintDamage = ({
  painter,
  digits,
  at,
  age,
}: PaintDamageParams) => {
  if (age > VISIBLE_FOR) return;

  digits.forEach((digit, index) => {
    const digitAge = age - index * DIGIT_DELAY;
    if (digitAge < 0) return;

    const name = `digit-${digit}` as const;
    const [, , width, height] = sprites.classic[name];
    const centre = at.x + (index + 0.5 - digits.length / 2) * DIGIT_WIDTH;
    drawSprite({
      painter,
      name,
      x: centre - width / 2,
      y: at.y - height - measureHop({ age: digitAge }),
    });
  });
};
