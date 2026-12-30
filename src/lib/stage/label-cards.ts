import { MOVE_NAMES, MOVES_OPTIONS } from "@/constants/moves.constants";
import sprites from "@/constants/sprites.json";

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

type LabelCardsParams = { sheet: HTMLImageElement };

export const labelCards = async ({ sheet }: LabelCardsParams) => {
  const { canvas, context } = createLayer(sheet);
  const font = `${FONT_SIZE}px ${getComputedStyle(document.body).fontFamily}`;
  await document.fonts.load(font);
  context.drawImage(sheet, 0, 0);

  for (const move of MOVES_OPTIONS) {
    for (const card of [`card-${move}`, `card-${move}-empty`] as const) {
      const [left, top, width, height] = sprites.classic[card];
      const label = drawLabel({ name: MOVE_NAMES[move], font, width, height });
      context.drawImage(label, left, top);
    }
  }

  return canvas;
};
