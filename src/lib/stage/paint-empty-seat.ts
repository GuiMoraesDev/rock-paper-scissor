import type { StagePoint } from "./arrange-stage";
import type { Painter } from "./stage.types";

const WIDTH = 56;
const HEIGHT = 80;

type PaintEmptySeatParams = { painter: Painter; at: StagePoint };

export const paintEmptySeat = ({
  painter: { context },
  at,
}: PaintEmptySeatParams) => {
  context.save();
  context.translate(at.x - WIDTH / 2, at.y - HEIGHT / 2);
  context.fillStyle = "rgba(20, 16, 52, 0.55)";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = "#fce69c";
  context.lineWidth = 2;
  context.setLineDash([4, 2]);
  context.strokeRect(1, 1, WIDTH - 2, HEIGHT - 2);
  context.restore();
};
