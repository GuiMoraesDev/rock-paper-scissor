import type { StagePoint } from "../arrange-stage";
import type { Painter } from "../stage.types";
import { getNoise } from "../tween/get-noise";

const SPARKLES = 14;

type PaintSparklesParams = {
  painter: Painter;
  at: StagePoint;
  progress: number;
};

export const paintSparkles = ({
  painter: { context },
  at,
  progress,
}: PaintSparklesParams) => {
  const size = progress < 0.6 ? 2 : 1;

  for (let index = 0; index < SPARKLES; index++) {
    const spreadX = (getNoise({ seed: index }) - 0.5) * 54;
    const spreadY = (getNoise({ seed: index + 7 }) - 0.5) * 76;
    const rise = progress * 30 * (1 + getNoise({ seed: index + 3 }));
    context.fillStyle = index % 3 ? "#fce69c" : "#ffffff";
    context.fillRect(
      Math.round(at.x + spreadX * (1 + progress * 0.4)),
      Math.round(at.y + spreadY - rise),
      size,
      size,
    );
  }
};
