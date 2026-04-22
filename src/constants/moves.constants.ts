import type { Move } from "@/@types/game.types";

export const MOVES_OPTIONS: Array<Move> = ["rock", "paper", "scissors"];

export const moveEmojiMap: Record<Move, string> = {
  rock: "🪨",
  paper: "📄",
  scissors: "✂️",
} as const;
