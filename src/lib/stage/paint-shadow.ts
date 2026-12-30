import { drawSprite } from "./draw-sprite";
import type { Painter } from "./stage.types";

type PaintShadowParams = {
  painter: Painter;
  x: number;
  y: number;
  width: number;
};

export const paintShadow = ({ painter, x, y, width }: PaintShadowParams) => {
  painter.context.globalAlpha = 0.38;
  drawSprite({
    painter,
    name: "shadow",
    x: x - width / 2,
    y: y - width * 0.16,
    width,
    height: width * 0.32,
  });
  painter.context.globalAlpha = 1;
};
