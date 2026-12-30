"use client";

import { useGameSSE } from "../../../../_src/providers/GameSSEProvider";
import { GamePlay } from "./_src/components/GamePlay";
import { RoundResultScreen } from "./_src/components/RoundResultScreen";

type GameViewProps = {
  gameId: string;
};

export const GameView = ({ gameId }: GameViewProps) => {
  const { game, lastRoundResult } = useGameSSE();

  if (!game) return null;

  const hasRoundResult = lastRoundResult?.round === game.currentRound;
  if (game.status === "playing" || !hasRoundResult)
    return <GamePlay key={game.currentRound} gameId={gameId} />;

  return <RoundResultScreen key={game.currentRound} gameId={gameId} />;
};
