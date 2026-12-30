import type { StagePoint } from "./arrange-stage";
import { drawSprite } from "./draw-sprite";
import { paintShadow } from "./paint-shadow";
import type { Painter, SpriteName } from "./stage.types";
import { getProgress } from "./tween/get-progress";

const BODY_CENTRE = 26;
const HIGHEST_JUMP = 60;

type PaintFighterParams = {
  painter: Painter;
  name: SpriteName;
  at: StagePoint;
  turn?: number;
  scaleX?: number;
  scaleY?: number;
  ground?: number;
  isFlipped?: boolean;
  hasShadow?: boolean;
};

export const paintFighter = ({
  painter,
  name,
  at,
  turn = 0,
  scaleX = 1,
  scaleY = 1,
  ground = at.y,
  isFlipped = false,
  hasShadow = true,
}: PaintFighterParams) => {
  const { context } = painter;
  const height = getProgress({
    time: ground - at.y,
    from: 0,
    to: HIGHEST_JUMP,
  });

  if (hasShadow)
    paintShadow({
      painter,
      x: at.x,
      y: ground,
      width: 40 * scaleX * (1 - 0.4 * height),
    });
  context.save();
  context.translate(Math.round(at.x), Math.round(at.y));
  context.translate(0, -BODY_CENTRE);
  context.rotate(turn);
  context.translate(0, BODY_CENTRE);
  context.scale(isFlipped ? -scaleX : scaleX, scaleY);
  drawSprite({ painter, name, x: -36, y: -68 });
  context.restore();
};
