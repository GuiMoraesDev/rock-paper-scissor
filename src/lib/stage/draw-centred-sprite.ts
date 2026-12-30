import sprites from "@/constants/sprites.json";
import type { StagePoint } from "./arrange-stage";
import { drawSprite } from "./draw-sprite";
import type { Painter, SpriteName } from "./stage.types";

type DrawCentredSpriteParams = {
  painter: Painter;
  name: SpriteName;
  at: StagePoint;
};

export const drawCentredSprite = ({
  painter,
  name,
  at,
}: DrawCentredSpriteParams) => {
  const [, , width, height] = sprites.classic[name];

  drawSprite({ painter, name, x: at.x - width / 2, y: at.y - height / 2 });
};
