import type { ArtStyle } from "@/constants/art-styles.constants";
import { MOVE_NAMES, MOVES_OPTIONS } from "@/constants/moves.constants";
import sprites from "@/constants/sprites.json";
import type { SpriteFrames } from "./stage.types";

const FONT_SIZE = 15;
const LABEL_BASELINE = 73;
const SOLID_ALPHA = 110;
const INK = [36, 24, 56, 255];
const CLEAR = [0, 0, 0, 0];

type CreateLayerParams = { width: number; height: number };

const createLayer = ({ width, height }: CreateLayerParams) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is not available");

  return { canvas, context };
};

type DrawLabelParams = CreateLayerParams & { name: string; font: string };

const drawLabel = ({ name, font, width, height }: DrawLabelParams) => {
  const { canvas, context } = createLayer({ width, height });
  context.font = font;
  context.fillText(
    name,
    Math.round((width + 1 - context.measureText(name).width) / 2),
    LABEL_BASELINE,
  );
  const pixels = context.getImageData(0, 0, width, height);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const isSolid = pixels.data[index + 3] > SOLID_ALPHA;
    pixels.data.set(isSolid ? INK : CLEAR, index);
  }
  context.putImageData(pixels, 0, 0);

  return canvas;
};

type ListStyleFramesParams = { style: ArtStyle["id"]; offset: number };

const listStyleFrames = ({ style, offset }: ListStyleFramesParams) =>
  Object.fromEntries(
    Object.entries(sprites[style]).map(([name, [left, top, ...size]]) => [
      name,
      [left, top + offset, ...size],
    ]),
  );

type BuildSpriteSheetParams = {
  classic: HTMLImageElement;
  styled: HTMLImageElement;
  style: ArtStyle["id"];
};

export const buildSpriteSheet = async ({
  classic,
  styled,
  style,
}: BuildSpriteSheetParams) => {
  const { canvas, context } = createLayer({
    width: Math.max(classic.width, styled.width),
    height: classic.height + styled.height,
  });
  const frames: SpriteFrames = {
    ...sprites.classic,
    ...listStyleFrames({ style, offset: classic.height }),
  };
  const font = `${FONT_SIZE}px ${getComputedStyle(document.body).fontFamily}`;
  await document.fonts.load(font);
  context.drawImage(classic, 0, 0);
  context.drawImage(styled, 0, classic.height);

  for (const move of MOVES_OPTIONS) {
    for (const card of [`card-${move}`, `card-${move}-empty`] as const) {
      const [left, top, width, height] = frames[card];
      const label = drawLabel({ name: MOVE_NAMES[move], font, width, height });
      context.drawImage(label, left, top);
    }
  }

  return { sprites: canvas, frames };
};
