import type { Game } from "@/@types/game.types";
import { ROUND_TIME_MS } from "@/constants/rounds.constants";

type StartRoundTimerParams = { game: Game };

export const startRoundTimer = ({ game }: StartRoundTimerParams): void => {
  game.roundDeadline =
    game.hasTimer && !game.aiDifficulty
      ? Date.now() + ROUND_TIME_MS
      : undefined;
};
