import type { StagePoint } from "./arrange-stage";
import type { Painter } from "./stage.types";
import { getProgress } from "./tween/get-progress";

const HEIGHT = 9;
const BORDERS = ["#241838", "#cc9446", "#241838"];

const LEVELS = [
  { above: 0.5, colours: ["#e0f4cc", "#74bc94", "#469682"] },
  { above: 0.25, colours: ["#fffbe2", "#f8d46c", "#cc9446"] },
  { above: -1, colours: ["#fcb070", "#dc4c3c", "#b42c3a"] },
];

type PaintGaugeParams = {
  painter: Painter;
  at: StagePoint;
  width: number;
  value: number;
};

export const paintGauge = ({
  painter: { context },
  at,
  width,
  value,
}: PaintGaugeParams) => {
  const filled = getProgress({ time: value, from: 0, to: 1 });
  const level = LEVELS.find(({ above }) => filled > above);

  BORDERS.forEach((colour, inset) => {
    context.fillStyle = colour;
    context.fillRect(
      at.x + inset,
      at.y + inset,
      width - inset * 2,
      HEIGHT - inset * 2,
    );
  });
  level?.colours.forEach((colour, row) => {
    context.fillStyle = colour;
    context.fillRect(
      at.x + 3,
      at.y + 3 + row,
      Math.round((width - 6) * filled),
      1,
    );
  });
};
