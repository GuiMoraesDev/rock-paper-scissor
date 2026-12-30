"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/atoms/Button";
import { MOVE_NAMES } from "@/constants/moves.constants";
import { clearPlayerToken } from "@/lib/player-session";
import type { Outcome } from "@/lib/stage/stage.types";
import { FightStage } from "../../../../_src/components/FightStage";
import { ResultWindow } from "../../../../_src/components/ResultWindow";
import { useGameSSE } from "../../../../_src/providers/GameSSEProvider";
import { getFight } from "../../../../_src/utils/get-fight";
import { getOutcome } from "../../../../_src/utils/get-outcome";
import { AnswerRematchButton } from "./_src/components/AnswerRematchButton";
import { RequestRematchButton } from "./_src/components/RequestRematchButton";

const TITLES: Record<Outcome, string> = {
  win: "You win!",
  lose: "You lose!",
  draw: "It's a tie!",
};

const ROUND_NOTES: Record<Outcome, string> = {
  win: "Won",
  lose: "Lost",
  draw: "Draw",
};

type ResultsViewProps = {
  gameId: string;
};

export const ResultsView = ({ gameId }: ResultsViewProps) => {
  const router = useRouter();
  const { game, playerIndex, rematchState, rematchRequesterName } =
    useGameSSE();
  const lastRound = game?.roundResults.at(-1);

  if (!game || !lastRound) return null;

  const outcome = getOutcome({ winner: game.winner, playerIndex });
  const myScore = game.players[playerIndex]?.score;
  const rival = game.players[1 - playerIndex];

  const goHome = () => {
    clearPlayerToken();
    router.push("/");
  };

  return (
    <FightStage
      data-testid="game-finished-screen"
      game={game}
      playerIndex={playerIndex}
      roundResult={lastRound}
      matchOutcome={outcome}
    >
      {({ line }) => (
        <ResultWindow
          title={TITLES[outcome]}
          line={`${line}\nFinal score ${myScore} to ${rival?.score}.`}
          outcome={outcome}
          sound={outcome === "win" ? "victory" : outcome}
        >
          <details data-testid="round-by-round">
            <summary className="cursor-pointer text-soft">
              Round by round
            </summary>
            <ol className="grid pt-1.5">
              {game.roundResults.map((roundResult) => {
                const round = getFight({ roundResult, playerIndex });
                return (
                  <li
                    key={roundResult.round}
                    className="grid grid-cols-[2rem_1fr_4.5rem] text-left"
                  >
                    <span className="text-gold">{roundResult.round}</span>
                    <span>
                      {MOVE_NAMES[round.mine]} v {MOVE_NAMES[round.rival]}
                    </span>
                    <span className="text-right text-soft">
                      {ROUND_NOTES[round.outcome]}
                    </span>
                  </li>
                );
              })}
            </ol>
          </details>

          {rematchState === "received" ? (
            <>
              <p role="status">{rematchRequesterName} wants a rematch!</p>
              <AnswerRematchButton gameId={gameId} />
            </>
          ) : (
            <footer className="grid grid-cols-2 gap-3">
              <Button data-testid="back-home-button" onClick={goHome}>
                Home
              </Button>
              {rematchState === "idle" ? (
                <RequestRematchButton gameId={gameId} />
              ) : (
                <p role="status" className="self-center text-soft">
                  Asked. Waiting...
                </p>
              )}
            </footer>
          )}
        </ResultWindow>
      )}
    </FightStage>
  );
};
