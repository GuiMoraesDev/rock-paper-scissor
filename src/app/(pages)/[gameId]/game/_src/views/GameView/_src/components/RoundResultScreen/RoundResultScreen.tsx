"use client";

import { Button } from "@/components/atoms/Button";
import type { Outcome } from "@/lib/stage/stage.types";
import { FightStage } from "../../../../../../../_src/components/FightStage";
import { ResultWindow } from "../../../../../../../_src/components/ResultWindow";
import { useGameSSE } from "../../../../../../../_src/providers/GameSSEProvider";
import { describeFight } from "../../../../../../../_src/utils/describe-fight";
import { useNextRoundMutation } from "../../../../../hooks/useNextRoundMutation";

const TITLES: Record<Outcome, string> = {
  win: "Crushed it",
  lose: "Oof",
  draw: "Too close",
};

type RoundResultScreenProps = {
  gameId: string;
};

export const RoundResultScreen = ({ gameId }: RoundResultScreenProps) => {
  const { game, playerIndex, lastRoundResult } = useGameSSE();
  const { mutate, isPending } = useNextRoundMutation();

  if (!game || !lastRoundResult) return null;

  return (
    <FightStage
      data-testid="round-result-screen"
      game={game}
      playerIndex={playerIndex}
      roundResult={lastRoundResult}
    >
      {({ isFullLength, ...fight }) =>
        game.status === "round-result" && (
          <ResultWindow
            title={TITLES[fight.outcome]}
            line={describeFight(fight)}
            outcome={fight.outcome}
          >
            <Button
              variant="main"
              data-testid="next-round-button"
              onClick={() => mutate({ gameId })}
              disabled={isPending || !isFullLength}
            >
              Next round
            </Button>
          </ResultWindow>
        )
      }
    </FightStage>
  );
};
