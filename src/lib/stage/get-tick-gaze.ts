import type { Move } from "@/@types/game.types";
import { MOVES_OPTIONS } from "@/constants/moves.constants";
import type { StageLayout, StagePoint } from "./arrange-stage";

const EYE_HEIGHT = 25;
const POINTER_INTEREST = 1800;
const GLANCE_LENGTH = 1100;

export type StagePointer = StagePoint & { movedAt: number };

type GetTickGazeParams = {
  layout: StageLayout;
  now: number;
  hoveredMove: Move | null;
  pointer: StagePointer | null;
};

const findTarget = ({
  layout,
  now,
  hoveredMove,
  pointer,
}: GetTickGazeParams): StagePoint => {
  if (hoveredMove) return layout.hand[hoveredMove];
  if (pointer && now - pointer.movedAt < POINTER_INTEREST)
    return { x: pointer.x * layout.width, y: pointer.y * layout.height };

  const glance = Math.floor(now / GLANCE_LENGTH) % (MOVES_OPTIONS.length + 1);
  const move = MOVES_OPTIONS[glance];
  return move ? layout.hand[move] : layout.tick;
};

export const getTickGaze = (params: GetTickGazeParams): StagePoint => {
  const target = findTarget(params);
  const x = target.x - params.layout.tick.x;
  const y = target.y - params.layout.tick.y + EYE_HEIGHT;
  const distance = Math.hypot(x, y) || 1;

  return { x: x / distance, y: y / distance };
};
