import sprites from "@/constants/sprites.json";
import type { StagePoint } from "./arrange-stage";
import { paintShadow } from "./paint-shadow";
import type { Painter, SpriteName } from "./stage.types";

const BODY_HEIGHT = 58;
const FOOT = 68;

type PaintActorParams = {
  painter: Painter;
  name: SpriteName;
  at: StagePoint;
  delay: number;
  isFlipped?: boolean;
};

export const paintActor = ({
  painter,
  name,
  at,
  delay,
  isFlipped = false,
}: PaintActorParams) => {
  const { context, images, step } = painter;
  const [left, top, width, height] = sprites.classic[name];
  const breath = Math.floor((step + delay) / 4) % 2;
  const legsHeight = height - BODY_HEIGHT;

  paintShadow({ painter, ...at, width: 40 });
  context.save();
  context.translate(at.x, at.y - FOOT);
  if (isFlipped) context.scale(-1, 1);
  context.drawImage(
    images.sprites,
    left,
    top,
    width,
    BODY_HEIGHT,
    -width / 2,
    breath,
    width,
    BODY_HEIGHT,
  );
  context.drawImage(
    images.sprites,
    left,
    top + BODY_HEIGHT,
    width,
    legsHeight,
    -width / 2,
    BODY_HEIGHT,
    width,
    legsHeight,
  );
  context.restore();
};
