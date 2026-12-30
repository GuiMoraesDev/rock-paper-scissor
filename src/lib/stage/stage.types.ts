import type { Move } from "@/@types/game.types";
import type sprites from "@/constants/sprites.json";
import type { StageLayout } from "./arrange-stage";

export type SpriteName = keyof typeof sprites.classic;

export type StageScene = "home" | "day" | "dusk" | "night";

export type SceneImages = Record<
  "sky" | "cloud" | "land" | "frame" | "weave",
  HTMLImageElement
> & { sprites: HTMLCanvasElement };

export type Outcome = "win" | "lose" | "draw";

export type Fight = { mine: Move; rival: Move; outcome: Outcome };

export type Painter = {
  context: CanvasRenderingContext2D;
  images: SceneImages;
  layout: StageLayout;
  step: number;
  now: number;
  isStill: boolean;
};
