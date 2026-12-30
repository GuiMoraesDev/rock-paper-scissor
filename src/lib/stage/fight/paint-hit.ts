import type { StagePoint } from "../arrange-stage";
import { drawCentredSprite } from "../draw-centred-sprite";
import type { Painter } from "../stage.types";

type PaintHitParams = { painter: Painter; at: StagePoint; age: number };

export const paintHit = ({ painter, at, age }: PaintHitParams) => {
  if (age < 0 || age >= 260) return;

  drawCentredSprite({
    painter,
    name: age < 90 ? "burst-small" : "burst-large",
    at,
  });
};
