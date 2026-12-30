import type { StagePoint } from "./arrange-stage";
import { drawSprite } from "./draw-sprite";
import { paintShadow } from "./paint-shadow";
import type { Painter, SpriteName } from "./stage.types";
import { getProgress } from "./tween/get-progress";

const INK = "#241838";
const EYELID = "#fcf6e4";
const MARKS = 12;
const URGENT_MARKS = 3;
const MARK_COLOURS = { lit: "#5c4078", urgent: "#dc4c3c", spent: "#d8cabe" };
const BODY_CENTRE = 24;
const HIGHEST_JUMP = 50;
const EYES = [
  { x: -5, notch: 1 },
  { x: 4, notch: -1 },
];

const POSES = {
  calm: { frames: ["tick-calm-0"], eyes: "open" },
  happy: { frames: ["tick-happy-0"], eyes: "open" },
  wave: { frames: ["tick-wave-0", "tick-wave-1"], eyes: "open" },
  hips: { frames: ["tick-hips-0", "tick-hips-1"], eyes: "lidded" },
  wrist: { frames: ["tick-wrist-0"], eyes: "lidded" },
  cross: { frames: ["tick-cross-0", "tick-cross-1"], eyes: "cross" },
  angry: { frames: ["tick-angry-0", "tick-angry-1"], eyes: "cross" },
  stomp: { frames: ["tick-stomp-0"], eyes: "cross" },
  jump: { frames: ["tick-jump-0"], eyes: "none" },
} as const satisfies Record<
  string,
  { frames: SpriteName[]; eyes: "open" | "lidded" | "cross" | "none" }
>;

export type TickPose = keyof typeof POSES;

type PaintEyesParams = {
  context: CanvasRenderingContext2D;
  eyes: (typeof POSES)[TickPose]["eyes"];
  gaze: StagePoint;
  isBlinking: boolean;
};

const paintEyes = ({ context, eyes, gaze, isBlinking }: PaintEyesParams) => {
  if (eyes === "none") return;

  const isOpen = eyes === "open";
  const height = isOpen ? 4 : 2;
  const top = { open: -27, lidded: -24, cross: -25 }[eyes];

  for (const { x, notch } of EYES) {
    if (isBlinking && isOpen) {
      context.fillStyle = EYELID;
      context.fillRect(x - 3, -30, 8, 10);
      context.fillStyle = INK;
      context.fillRect(x - 2, -24, 5, 1);
      continue;
    }

    const pupilX = x + Math.round(gaze.x * 1.2);
    const pupilY = top + Math.round(gaze.y * (isOpen ? 1.4 : 0.5));
    context.fillStyle = INK;
    context.fillRect(pupilX, pupilY, 2, height);
    context.fillRect(pupilX + notch, pupilY + (isOpen ? 1 : 0), 1, 2);
    if (!isOpen) continue;
    context.fillStyle = "#ffffff";
    context.fillRect(pupilX, pupilY, 1, 1);
  }
};

type PaintHourMarksParams = {
  context: CanvasRenderingContext2D;
  timeLeft: number;
};

const paintHourMarks = ({ context, timeLeft }: PaintHourMarksParams) => {
  const litMarks = Math.ceil(MARKS * timeLeft);
  const litColour =
    litMarks <= URGENT_MARKS ? MARK_COLOURS.urgent : MARK_COLOURS.lit;

  for (let mark = 0; mark < MARKS; mark++) {
    const angle = (mark * Math.PI) / 6 - Math.PI / 2;
    context.fillStyle = mark < litMarks ? litColour : MARK_COLOURS.spent;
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
  gaze?: StagePoint;
  foot?: number;
  timeLeft?: number;
  turn?: number;
  scaleX?: number;
  scaleY?: number;
  ground?: number;
};

export const paintTick = ({
  painter,
  pose,
  at,
  gaze = { x: 0, y: 0 },
  foot = 0,
  timeLeft = 1,
  turn = 0,
  scaleX = 1,
  scaleY = 1,
  ground = at.y,
}: PaintTickParams) => {
  const { context, step, isStill } = painter;
  const { frames, eyes } = POSES[pose];
  const height = getProgress({
    time: ground - at.y,
    from: 0,
    to: HIGHEST_JUMP,
  });

  paintShadow({ painter, x: at.x, y: ground, width: 32 * (1 - 0.4 * height) });
  context.save();
  context.translate(Math.round(at.x), Math.round(at.y));
  context.translate(0, -BODY_CENTRE);
  context.rotate(turn);
  context.translate(0, BODY_CENTRE);
  context.scale(scaleX, scaleY);
  drawSprite({ painter, name: frames[foot % frames.length], x: -30, y: -60 });
  drawSprite({ painter, name: "tick-hat", x: -30, y: -60 });
  paintEyes({ context, eyes, gaze, isBlinking: !isStill && step % 40 > 37 });
  paintHourMarks({ context, timeLeft });
  context.restore();
};
