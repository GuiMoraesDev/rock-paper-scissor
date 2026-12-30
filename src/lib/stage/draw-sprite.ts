import sprites from "@/constants/sprites.json";
import type { Painter, SpriteName } from "./stage.types";

type DrawSpriteParams = {
  painter: Painter;
  name: SpriteName;
  x: number;
  y: number;
  width?: number;
  height?: number;
};

export const drawSprite = ({
  painter: { context, images },
  name,
  x,
  y,
  width,
  height,
}: DrawSpriteParams) => {
  const [left, top, spriteWidth, spriteHeight] = sprites.classic[name];

  context.drawImage(
    images.sprites,
    left,
    top,
    spriteWidth,
    spriteHeight,
    Math.round(x),
    Math.round(y),
    Math.round(width ?? spriteWidth),
    Math.round(height ?? spriteHeight),
  );
};
