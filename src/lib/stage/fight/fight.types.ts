import type { Move } from "@/@types/game.types";
import type { StagePoint } from "../arrange-stage";
import type { Fight, Painter } from "../stage.types";

export type FightFrame = {
  painter: Painter;
  fight: Fight;
  time: number;
  frame: number;
  isOver: boolean;
};

export type FinishFrame = FightFrame & {
  winnerAt: StagePoint;
  loserAt: StagePoint;
  direction: number;
  bounce: number;
  wordX: number;
};

export type DrawFrame = FightFrame & { progress: number; move: Move };
