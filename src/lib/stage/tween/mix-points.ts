import type { StagePoint } from "../arrange-stage";
import { mixNumbers } from "./mix-numbers";

type MixPointsParams = { from: StagePoint; to: StagePoint; progress: number };

export const mixPoints = ({
  from,
  to,
  progress,
}: MixPointsParams): StagePoint => ({
  x: mixNumbers({ from: from.x, to: to.x, progress }),
  y: mixNumbers({ from: from.y, to: to.y, progress }),
});
