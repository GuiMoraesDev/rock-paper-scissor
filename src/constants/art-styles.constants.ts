import type { Move } from "@/@types/game.types";

type FinishHit =
  | "splat"
  | "wrap"
  | "snip"
  | "clonk"
  | "ribbit"
  | "slash"
  | "roast"
  | "splosh"
  | "zap"
  | "clang"
  | "folded"
  | "slice";

export type ArtStyle = {
  id: "classic" | "medieval" | "dragon" | "robot";
  name: string;
  hasBlades: boolean;
  hasOrbs: boolean;
  hits: Record<Move, FinishHit>;
  finishers: Record<Move, string>;
  draws: Record<Move, string>;
  winLines: Record<Move, string>;
  drawLines: Record<Move, string>;
};

export const ART_STYLES: [ArtStyle, ...ArtStyle[]] = [
  {
    id: "classic",
    name: "Classic",
    hasBlades: true,
    hasOrbs: false,
    hits: { rock: "splat", paper: "wrap", scissors: "snip" },
    finishers: {
      rock: "Boulder Drop",
      paper: "Blanket Wrap",
      scissors: "Snip Dash",
    },
    draws: {
      rock: "Double Headbutt",
      paper: "Slap Fight",
      scissors: "Tangled Blades",
    },
    winLines: {
      rock: "Rock flattens Scissors.",
      paper: "Paper tucks Rock in.",
      scissors: "Scissors snip Paper in two.",
    },
    drawLines: {
      rock: "Two rocks, no brains.",
      paper: "Everybody needs a bandage.",
      scissors: "Nobody can let go.",
    },
  },
  {
    id: "medieval",
    name: "Medieval",
    hasBlades: false,
    hasOrbs: false,
    hits: { rock: "clonk", paper: "ribbit", scissors: "slash" },
    finishers: {
      rock: "Mace Drop",
      paper: "Frog Hex",
      scissors: "Twin Daggers",
    },
    draws: { rock: "Helmet Clash", paper: "Beard Slap", scissors: "Hood Bonk" },
    winLines: {
      rock: "The warrior flattens the ranger.",
      paper: "The mage makes a frog.",
      scissors: "The ranger floors the mage.",
    },
    drawLines: {
      rock: "Two helmets, one headache.",
      paper: "Very wise. Very bruised.",
      scissors: "Neither saw that coming.",
    },
  },
  {
    id: "dragon",
    name: "Dragon",
    hasBlades: false,
    hasOrbs: false,
    hits: { rock: "roast", paper: "splosh", scissors: "zap" },
    finishers: {
      rock: "Fire Flop",
      paper: "Acid Splash",
      scissors: "Thunder Dash",
    },
    draws: { rock: "Hot Heads", paper: "Slime Slap", scissors: "Static Shock" },
    winLines: {
      rock: "Fire flattens Thunder.",
      paper: "Acid puts Fire out.",
      scissors: "Thunder zaps Acid.",
    },
    drawLines: {
      rock: "Too hot to handle.",
      paper: "Everybody is sticky.",
      scissors: "Shocking.",
    },
  },
  {
    id: "robot",
    name: "Robots",
    hasBlades: false,
    hasOrbs: true,
    hits: { rock: "clang", paper: "folded", scissors: "slice" },
    finishers: {
      rock: "Boulder Press",
      paper: "Express Mail",
      scissors: "Shear Dash",
    },
    draws: {
      rock: "Hard Reset",
      paper: "Paper Jam",
      scissors: "Crossed Wires",
    },
    winLines: {
      rock: "Boulder bot crushes Shear bot.",
      paper: "Paper bot mails Boulder bot.",
      scissors: "Shear bot trims Paper bot.",
    },
    drawLines: {
      rock: "Both need a reboot.",
      paper: "Paper jam.",
      scissors: "Warranty void.",
    },
  },
];
