import type sprites from "@/constants/sprites.json";
import type { StageLayout } from "./arrange-stage";

export type SpriteName = keyof typeof sprites.classic;

export type StageScene = "home" | "day" | "dusk" | "night";

export type SceneImages = Record<
  "sky" | "cloud" | "land" | "sprites",
  HTMLImageElement
>;

export type Painter = {
  context: CanvasRenderingContext2D;
  images: SceneImages;
  layout: StageLayout;
  step: number;
};
