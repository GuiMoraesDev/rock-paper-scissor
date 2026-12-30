import type { Move } from "@/@types/game.types";
import type { Fight } from "@/lib/stage/stage.types";
import type { SoundCue } from "./sound-effects";

const BRAWL: SoundCue[] = [
  [500, "flip"],
  [1000, "jump"],
  [1400, "land"],
  [2000, "bonk"],
  [2333, "slap"],
  [2667, "bonk"],
];

const FINISHERS: Record<Move, SoundCue[]> = {
  rock: [
    [3000, "jump"],
    [3400, "splat"],
  ],
  paper: [
    [3000, "jump"],
    [3350, "wrap"],
  ],
  scissors: [
    [3050, "dash"],
    [3250, "snip"],
  ],
};

const DRAWS: Record<Move, SoundCue[]> = {
  rock: [
    [3290, "dash"],
    [3480, "bonk"],
    [3920, "land"],
  ],
  paper: [
    [3067, "slap"],
    [3400, "slap"],
    [3733, "slap"],
  ],
  scissors: [
    [3230, "clink"],
    [3800, "clink"],
  ],
};

export const getFightCues = ({ mine, rival, outcome }: Fight): SoundCue[] => {
  if (outcome === "draw") return [...BRAWL, ...DRAWS[mine]];

  return [...BRAWL, ...FINISHERS[outcome === "win" ? mine : rival]];
};
