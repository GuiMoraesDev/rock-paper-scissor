import type { StagePoint } from "./arrange-stage";
import type { Painter } from "./stage.types";

const CORNER = 8;
const INSET = 4;
const FRAME_SLICES = [0, 8, 16];

type PaintPanelParams = {
  painter: Painter;
  at: StagePoint;
  width: number;
  height: number;
};

export const paintPanel = ({
  painter: { context, images },
  at,
  width,
  height,
}: PaintPanelParams) => {
  const targets = (length: number) => [
    { start: 0, size: CORNER },
    { start: CORNER, size: length - CORNER * 2 },
    { start: length - CORNER, size: CORNER },
  ];

  context.drawImage(
    images.weave,
    0,
    0,
    width - CORNER,
    images.weave.height,
    at.x + INSET,
    at.y + INSET,
    width - CORNER,
    height - CORNER,
  );
  targets(width).forEach((column, columnIndex) => {
    targets(height).forEach((row, rowIndex) => {
      if (columnIndex === 1 && rowIndex === 1) return;
      context.drawImage(
        images.frame,
        FRAME_SLICES[columnIndex],
        FRAME_SLICES[rowIndex],
        CORNER,
        CORNER,
        at.x + column.start,
        at.y + row.start,
        column.size,
        row.size,
      );
    });
  });
};
