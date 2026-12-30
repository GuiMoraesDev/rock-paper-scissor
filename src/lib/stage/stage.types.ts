import type { Move } from "@/@types/game.types";
import type { ArtStyle } from "@/constants/art-styles.constants";
import type sprites from "@/constants/sprites.json";
import type { StageLayout } from "./arrange-stage";

type SpriteSheets = typeof sprites;

export type SpriteName = {
  [Style in keyof SpriteSheets]: keyof SpriteSheets[Style];
}[keyof SpriteSheets];

export type SpriteFrames = SpriteSheets["classic"] &
  Partial<Record<SpriteName, number[]>>;

export type StageScene = "home" | "day" | "dusk" | "night";

export type SceneImages = Record<
  "sky" | "cloud" | "land" | "frame" | "weave",
  HTMLImageElement
> & { sprites: HTMLCanvasElement; frames: SpriteFrames; artStyle: ArtStyle };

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
