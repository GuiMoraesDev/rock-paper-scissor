import type { Outcome } from "../stage.types";
import { getProgress } from "../tween/get-progress";

type MeasureHealthParams = { time: number; outcome: Outcome };

export const measureHealth = ({ time, outcome }: MeasureHealthParams) => {
  const worn = 1 - 0.4 * getProgress({ time, from: 1950, to: 2850 });
  const blow = getProgress({ time, from: 3400, to: 3650 });
  const beaten = worn * (1 - blow);

  if (outcome === "win") return { mine: worn, rival: beaten };
  if (outcome === "lose") return { mine: beaten, rival: worn };

  const shared = worn * (1 - blow * 0.75);
  return { mine: shared, rival: shared };
};
