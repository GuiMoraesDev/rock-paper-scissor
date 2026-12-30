import type { StagePoint } from "./arrange-stage";
import { drawSprite } from "./draw-sprite";
import { paintShadow } from "./paint-shadow";
import type { Painter } from "./stage.types";

const INK = "#241838";
const EYELID = "#fcf6e4";
const HOUR_MARK = "#5c4078";
const EYES = [
  { x: -5, notch: 1 },
  { x: 4, notch: -1 },
];

export type TickPose = "calm" | "cross" | "happy" | "wave";

type PaintFaceParams = {
  context: CanvasRenderingContext2D;
  pose: TickPose;
  gaze: StagePoint;
  isBlinking: boolean;
};

const paintEyes = ({ context, pose, gaze, isBlinking }: PaintFaceParams) => {
  const isCross = pose === "cross";
  const pupilHeight = isCross ? 2 : 4;

  for (const { x, notch } of EYES) {
    if (isBlinking && !isCross) {
      context.fillStyle = EYELID;
      context.fillRect(x - 3, -30, 8, 10);
      context.fillStyle = INK;
      context.fillRect(x - 2, -24, 5, 1);
      continue;
    }

    const left = x + Math.round(gaze.x * 1.2);
    const top = (isCross ? -25 : -27) + Math.round(gaze.y);
    context.fillStyle = INK;
    context.fillRect(left, top, 2, pupilHeight);
    context.fillRect(left + notch, top + (isCross ? 0 : 1), 1, 2);
    if (isCross) continue;
    context.fillStyle = "#ffffff";
    context.fillRect(left, top, 1, 1);
  }
};

const paintHourMarks = ({ context }: Pick<PaintFaceParams, "context">) => {
  context.fillStyle = HOUR_MARK;
  for (let hour = 0; hour < 12; hour++) {
    const angle = (hour * Math.PI) / 6;
    context.fillRect(
      Math.round(Math.cos(angle) * 9.8 - 0.5),
      Math.round(-23 + Math.sin(angle) * 9.6 - 0.5),
      1,
      1,
    );
  }
};

type PaintTickParams = {
  painter: Painter;
  pose: TickPose;
  at: StagePoint;
  gaze: StagePoint;
  foot?: 0 | 1;
  lift?: number;
};

export const paintTick = ({
  painter,
  pose,
  at,
  gaze,
  foot = 0,
  lift = 0,
}: PaintTickParams) => {
  const { context, step } = painter;

  paintShadow({ painter, ...at, width: 32 });
  const name =
    pose === "wave"
      ? (`tick-wave-${foot}` as const)
      : (`tick-${pose}-0` as const);
  const top = Math.round(at.y - lift);
  drawSprite({ painter, name, x: at.x - 30, y: top - 60 });
  context.save();
  context.translate(at.x, top);
  paintEyes({ context, pose, gaze, isBlinking: step % 40 > 37 });
  paintHourMarks({ context });
  context.restore();
};
