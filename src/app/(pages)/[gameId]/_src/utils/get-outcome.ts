import type { RoundResult } from "@/@types/game.types";
import type { Outcome } from "@/lib/stage/stage.types";

type GetOutcomeParams = {
  winner: RoundResult["winner"] | undefined;
  playerIndex: number;
};

export const getOutcome = ({
  winner,
  playerIndex,
}: GetOutcomeParams): Outcome => {
  if (!winner || winner === "draw") return "draw";

  return winner === `player${playerIndex + 1}` ? "win" : "lose";
};
