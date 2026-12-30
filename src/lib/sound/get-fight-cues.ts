import type { Move } from "@/@types/game.types";
import type { ArtStyle } from "@/constants/art-styles.constants";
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

const SHOTS: SoundCue[] = [[1480, "pew"]];

const WIND_UPS: Record<Move, SoundCue> = {
  rock: [3000, "jump"],
  paper: [3000, "jump"],
  scissors: [3050, "dash"],
};

const HIT_TIMES: Record<Move, number> = {
  rock: 3400,
  paper: 3350,
  scissors: 3250,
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

type GetFightCuesParams = { fight: Fight; artStyle: ArtStyle };

const getEndingCues = ({
  fight: { mine, rival, outcome },
  artStyle: { hits, hasBlades },
}: GetFightCuesParams): SoundCue[] => {
  if (outcome === "draw")
    return DRAWS[mine === "scissors" && !hasBlades ? "rock" : mine];

  const winner = outcome === "win" ? mine : rival;
  return [WIND_UPS[winner], [HIT_TIMES[winner], hits[winner]]];
};

export const getFightCues = (params: GetFightCuesParams): SoundCue[] => [
  ...BRAWL,
  ...(params.artStyle.hasOrbs ? SHOTS : []),
  ...getEndingCues(params),
];
