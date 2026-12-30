import type { Move } from "@/@types/game.types";
import type { StagePoint } from "../arrange-stage";
import { paintCard } from "../paint-card";
import type { Painter, SpriteName } from "../stage.types";
import { getProgress } from "../tween/get-progress";

type PaintFlipParams = {
  painter: Painter;
  back: SpriteName;
  move: Move;
  at: StagePoint;
  time: number;
};

export const paintFlip = ({
  painter,
  back,
  move,
  at,
  time,
}: PaintFlipParams) => {
  const turn = getProgress({ time, from: 500, to: 900 });
  const vanish = getProgress({ time, from: 1080, to: 1380 });
  if (vanish >= 1) return;

  const face =
    time > 1000 ? (`card-${move}-empty` as const) : (`card-${move}` as const);
  const isTurning = turn > 0 && turn < 1;
  const width = isTurning ? Math.max(0.1, Math.abs(1 - 2 * turn)) : 1;

  paintCard({
    painter,
    name: turn < 0.5 ? back : face,
    at,
    scaleX: width * (1 - vanish),
    scaleY: 1 + vanish * 0.2,
    shadowWidth: 54 * (1 - vanish),
  });
};
