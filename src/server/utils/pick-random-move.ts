import type { Move } from "@/@types/game.types";
import { MOVES_OPTIONS } from "@/constants/moves.constants";

export const pickRandomMove = (): Move =>
  MOVES_OPTIONS[Math.floor(Math.random() * MOVES_OPTIONS.length)];
