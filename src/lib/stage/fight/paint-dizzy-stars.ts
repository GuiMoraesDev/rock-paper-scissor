import type { StagePoint } from "../arrange-stage";
import { drawCentredSprite } from "../draw-centred-sprite";
import type { Painter } from "../stage.types";

const STAR_ANGLES = [0, 2.09, 4.18];

type PaintDizzyStarsParams = { painter: Painter; at: StagePoint; time: number };

export const paintDizzyStars = ({
  painter,
  at,
  time,
}: PaintDizzyStarsParams) => {
  for (const offset of STAR_ANGLES) {
    const angle = time / 260 + offset;
    drawCentredSprite({
      painter,
      name: "star",
      at: { x: at.x + Math.cos(angle) * 20, y: at.y + Math.sin(angle) * 6 },
    });
  }
};
