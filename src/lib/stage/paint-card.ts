import type { StagePoint } from "./arrange-stage";
import { drawSprite } from "./draw-sprite";
import { paintShadow } from "./paint-shadow";
import type { Painter, SpriteName } from "./stage.types";

type PaintCardParams = {
  painter: Painter;
  name: SpriteName;
  at: StagePoint;
};

export const paintCard = ({ painter, name, at }: PaintCardParams) => {
  paintShadow({ painter, x: at.x, y: at.y + 36, width: 54 });
  drawSprite({ painter, name, x: at.x - 28, y: at.y - 40 });
};
