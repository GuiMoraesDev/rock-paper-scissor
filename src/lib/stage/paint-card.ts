import type { StagePoint } from "./arrange-stage";
import { drawSprite } from "./draw-sprite";
import { paintShadow } from "./paint-shadow";
import type { Painter, SpriteName } from "./stage.types";

type PaintCardParams = {
  painter: Painter;
  name: SpriteName;
  at: StagePoint;
  scaleX?: number;
  scaleY?: number;
  shadowWidth?: number;
};

export const paintCard = ({
  painter,
  name,
  at,
  scaleX = 1,
  scaleY = 1,
  shadowWidth = 54,
}: PaintCardParams) => {
  const { context } = painter;

  if (shadowWidth > 0)
    paintShadow({ painter, x: at.x, y: at.y + 38, width: shadowWidth });
  context.save();
  context.translate(Math.round(at.x), Math.round(at.y));
  context.scale(scaleX, scaleY);
  drawSprite({ painter, name, x: -28, y: -40 });
  context.restore();
};
