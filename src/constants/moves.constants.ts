import type { Move } from "@/@types/game.types";

export const MOVES_OPTIONS: Array<Move> = ["rock", "paper", "scissors"];

export const MOVE_NAMES: Record<Move, string> = {
  rock: "Rock",
  paper: "Paper",
  scissors: "Scissors",
};
