"use client";

import { useCallback, useState } from "react";
import type { Move } from "@/@types/game.types";
import { SpeechBubble, useStageLayout } from "@/components/atoms/Stage";
import { MOVE_NAMES } from "@/constants/moves.constants";
import { getCardBackSprite } from "@/lib/stage/get-card-back-sprite";
import { paintCard } from "@/lib/stage/paint-card";
import { paintEmptySeat } from "@/lib/stage/paint-empty-seat";
import { paintHand } from "@/lib/stage/paint-hand";
import { paintPlayedCard } from "@/lib/stage/paint-played-card";
import { paintTick } from "@/lib/stage/paint-tick";
import type { Painter } from "@/lib/stage/stage.types";
import { MatchStage } from "../../../../../../../_src/components/MatchStage";
import { useGameSSE } from "../../../../../../../_src/providers/GameSSEProvider";
import { useMakeMovesMutation } from "../../../../../hooks/useMakeMovesMutation";
import { MoveButtons } from "../MoveButtons";

const TICK_HEIGHT = 60;
const DESK_EDGE = 196;

const QUIPS: Record<Move, string> = {
  rock: "Rock? Bold.",
  paper: "Paper? Okay...",
  scissors: "Ooh, sharp.",
};

type TickLineProps = { children: string };

const TickLine = ({ children }: TickLineProps) => {
  const layout = useStageLayout();
  if (!layout) return null;

  const { tick, desk, isWide } = layout;
  return (
    <SpeechBubble
      at={{ x: tick.x, y: tick.y - TICK_HEIGHT }}
      minX={isWide ? desk.x + DESK_EDGE : undefined}
    >
      {children}
    </SpeechBubble>
  );
};

type PlayedMove = { move: Move; playedAt: number };

type GamePlayProps = {
  gameId: string;
};

export const GamePlay = ({ gameId }: GamePlayProps) => {
  const { game, playerIndex } = useGameSSE();
  const { mutate, isPending } = useMakeMovesMutation();
  const [startedAt] = useState(() => performance.now());
  const [played, setPlayed] = useState<PlayedMove | null>(null);
  const [hoveredMove, setHoveredMove] = useState<Move | null>(null);

  const me = game?.players[playerIndex];
  const hasChosen = Boolean(me?.hasChosen);
  const playedMove = played?.move ?? me?.move ?? null;
  const rival = game?.players[1 - playerIndex];
  const players = game?.players ?? [];
  const myBack = me && getCardBackSprite({ players, playerIndex });
  const rivalBack =
    rival && getCardBackSprite({ players, playerIndex: 1 - playerIndex });
  const hasRivalChosen = Boolean(rival?.hasChosen);
  const isLocked = hasChosen || isPending;

  const paint = useCallback(
    (painter: Painter) => {
      if (!myBack || !rivalBack) return;

      const { layout, now, step } = painter;

      if (hasRivalChosen)
        paintCard({ painter, name: rivalBack, at: layout.rivalSeat });
      else paintEmptySeat({ painter, at: layout.rivalSeat });
      paintHand({
        painter,
        playedMove,
        hoveredMove: isLocked ? null : hoveredMove,
        dealtFor: now - startedAt,
      });
      if (played)
        paintPlayedCard({
          painter,
          move: played.move,
          back: myBack,
          playedFor: now - played.playedAt,
        });
      else if (hasChosen) paintCard({ painter, name: myBack, at: layout.slot });
      else paintEmptySeat({ painter, at: layout.slot });
      paintTick({
        painter,
        pose: isLocked ? "happy" : "calm",
        at: layout.tick,
        gaze: isLocked
          ? { x: 0, y: 0 }
          : { x: Math.sin(step / 9), y: layout.isWide ? 0 : 1 },
      });
    },
    [
      hasRivalChosen,
      hasChosen,
      isLocked,
      played,
      playedMove,
      hoveredMove,
      startedAt,
      myBack,
      rivalBack,
    ],
  );

  if (!game) return null;

  const playMove = (move: Move) => {
    if (isLocked) return;
    setPlayed({ move, playedAt: performance.now() });
    mutate({ gameId, move }, { onError: () => setPlayed(null) });
  };

  const describeTick = () => {
    if (isLocked) return hasRivalChosen ? "Nice one." : "Now we wait.";
    if (hoveredMove) return QUIPS[hoveredMove];
    return hasRivalChosen ? "They picked. You?" : "Your move!";
  };

  const describeTurn = () => {
    if (hasChosen)
      return playedMove
        ? `You picked ${MOVE_NAMES[playedMove]}. Waiting for ${rival?.name}.`
        : `Waiting for ${rival?.name}.`;
    return hasRivalChosen
      ? `${rival?.name} has picked a card. Your move.`
      : `Round ${game.currentRound}. Choose a card.`;
  };

  return (
    <MatchStage
      data-testid="gameplay-screen"
      game={game}
      playerIndex={playerIndex}
      paint={paint}
    >
      <p role="status" className="sr-only">
        {describeTurn()}
      </p>
      <h2 className="absolute bottom-[12.25rem] left-1/2 max-w-[21rem] -translate-x-1/2 truncate">
        {isLocked ? `Waiting for ${rival?.name}` : "Your move"}
      </h2>
      <MoveButtons
        isDisabled={isLocked}
        onPlay={playMove}
        onHover={setHoveredMove}
      />
      <TickLine>{describeTick()}</TickLine>
    </MatchStage>
  );
};
