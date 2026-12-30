import type { RoundResult } from "@/@types/game.types";
import type { Fight } from "@/lib/stage/stage.types";
import { getOutcome } from "./get-outcome";

type GetFightParams = { roundResult: RoundResult; playerIndex: number };

export const getFight = ({
  roundResult: { moves, winner },
  playerIndex,
}: GetFightParams): Fight => ({
  mine: moves[playerIndex],
  rival: moves[1 - playerIndex],
  outcome: getOutcome({ winner, playerIndex }),
});
