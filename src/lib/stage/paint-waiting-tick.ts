import { ROUND_TIME_MS } from "@/constants/rounds.constants";
import type { StagePoint } from "./arrange-stage";
import { paintTick } from "./paint-tick";
import type { Painter } from "./stage.types";
import { getProgress } from "./tween/get-progress";

const POKE_LENGTH = 300;

type PaintWaitingTickParams = {
  painter: Painter;
  timeLeftMs: number | null;
  gaze: StagePoint;
  pokedFor: number | null;
};

export const paintWaitingTick = ({
  painter,
  timeLeftMs,
  gaze,
  pokedFor,
}: PaintWaitingTickParams) => {
  const { layout, step, now, isStill } = painter;
  const at = layout.tick;
  const secondsLeft = (timeLeftMs ?? ROUND_TIME_MS) / 1000;
  const shared = {
    painter,
    at,
    gaze,
    timeLeft: (secondsLeft * 1000) / ROUND_TIME_MS,
  };

  if (pokedFor !== null)
    return paintTick({
      ...shared,
      pose: "cross",
      gaze: { x: 0, y: 0 },
      scaleY: isStill
        ? 1
        : 0.8 + 0.2 * getProgress({ time: pokedFor, from: 0, to: POKE_LENGTH }),
    });
  if (secondsLeft > 11) return paintTick({ ...shared, pose: "calm" });
  if (secondsLeft > 7) {
    const isCheckingWrist = Math.floor((11 - secondsLeft) * 5) % 11 > 8;
    if (isCheckingWrist)
      return paintTick({ ...shared, pose: "wrist", gaze: { x: -1, y: -1 } });
    return paintTick({
      ...shared,
      pose: "hips",
      foot: !isStill && step % 5 < 2 ? 1 : 0,
    });
  }
  if (secondsLeft > 3)
    return paintTick({
      ...shared,
      pose: "cross",
      foot: !isStill && step % 3 === 1 ? 1 : 0,
    });

  const hop = isStill
    ? 0
    : Math.abs(Math.sin(now / 95)) * (5 + (3 - secondsLeft) * 3);
  const shake = isStill ? 0 : step % 2;
  paintTick({
    ...shared,
    pose: "angry",
    foot: shake,
    at: { x: at.x + shake, y: at.y - hop },
    ground: at.y,
  });
};
