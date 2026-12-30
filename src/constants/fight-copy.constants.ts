import type { Move } from "@/@types/game.types";

export const FINISHER_NAMES: Record<Move, string> = {
  rock: "Boulder Drop",
  paper: "Blanket Wrap",
  scissors: "Snip Dash",
};

export const DRAW_NAMES: Record<Move, string> = {
  rock: "Double Headbutt",
  paper: "Slap Fight",
  scissors: "Tangled Blades",
};

export const WIN_LINES: Record<Move, string> = {
  rock: "Rock flattens Scissors.",
  paper: "Paper tucks Rock in.",
  scissors: "Scissors snip Paper in two.",
};

export const DRAW_LINES: Record<Move, string> = {
  rock: "Two rocks, no brains.",
  paper: "Everybody needs a bandage.",
  scissors: "Nobody can let go.",
};
