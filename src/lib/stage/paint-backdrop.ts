import type { Painter, StageScene } from "./stage.types";

const CLOUD_STEPS = 6;

type PaintBackdropParams = { painter: Painter; scene: StageScene };

export const paintBackdrop = ({
  painter: { context, images, layout, step },
  scene,
}: PaintBackdropParams) => {
  const { x, y } = scene === "home" ? layout.world.home : layout.world.match;
  const drift = Math.floor(step / CLOUD_STEPS) % images.cloud.width;

  if (y > 0) context.drawImage(images.sky, 0, 0, 1, 1, 0, 0, layout.width, y);
  context.drawImage(images.sky, x, y);
  context.drawImage(images.cloud, x - drift, y);
  context.drawImage(images.cloud, x - drift + images.cloud.width, y);
  context.drawImage(images.land, x, y);
};
