"use client";

import clsx from "clsx";
import {
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Move } from "@/@types/game.types";
import { HotSpot } from "@/components/atoms/Stage";
import { MOVE_NAMES } from "@/constants/moves.constants";
import { ROUND_TIME_MS } from "@/constants/rounds.constants";
import { playSound } from "@/lib/sound/play-sound";
import { getCardBackSprite } from "@/lib/stage/get-card-back-sprite";
import { getTickGaze, type StagePointer } from "@/lib/stage/get-tick-gaze";
import { paintCard } from "@/lib/stage/paint-card";
import { paintEmptySeat } from "@/lib/stage/paint-empty-seat";
import { paintGauge } from "@/lib/stage/paint-gauge";
import { paintHand } from "@/lib/stage/paint-hand";
import { paintPlayedCard } from "@/lib/stage/paint-played-card";
import { paintTick } from "@/lib/stage/paint-tick";
import { paintWaitingTick } from "@/lib/stage/paint-waiting-tick";
import type { Painter } from "@/lib/stage/stage.types";
import { focusOnMount } from "@/utils/focus-on-mount";
import { MatchStage } from "../../../../../../../_src/components/MatchStage";
import { TickLine } from "../../../../../../../_src/components/TickLine";
import { useGameSSE } from "../../../../../../../_src/providers/GameSSEProvider";
import { useMakeMovesMutation } from "../../../../../hooks/useMakeMovesMutation";
import { usePoke } from "../../../../../hooks/usePoke";
import { useSecondsLeft } from "../../../../../hooks/useSecondsLeft";
import { useTimeoutRoundMutation } from "../../../../../hooks/useTimeoutRoundMutation";
import { MoveButtons } from "../MoveButtons";

const HALF_SECOND = 500;
const CHEER_LENGTH = 1300;
const GAUGE = { x: 76, y: 11, width: 92 };

const QUIPS: Record<Move, string> = {
  rock: "Rock? Bold.",
  paper: "Paper? Okay...",
  scissors: "Ooh, sharp.",
};

type PlayedMove = { move: Move; playedAt: number; isLate: boolean };

type GamePlayProps = {
  gameId: string;
};

export const GamePlay = ({ gameId }: GamePlayProps) => {
  const { game, playerIndex, roundEndsAt } = useGameSSE();
  const { mutate, isPending } = useMakeMovesMutation();
  const { mutate: submitTimeout } = useTimeoutRoundMutation();
  const secondsLeft = useSecondsLeft();
  const { pokedAt, pokeTick } = usePoke();
  const pointerRef = useRef<StagePointer | null>(null);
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

  const round = game?.currentRound;
  const isTimeUp = secondsLeft === 0;
  const isImpatient = secondsLeft !== null && secondsLeft <= 7;
  const isUrgent = secondsLeft !== null && secondsLeft <= 3;

  useEffect(() => {
    if (isTimeUp && round) submitTimeout({ gameId, round });
  }, [isTimeUp, gameId, round, submitTimeout]);

  useEffect(() => playSound({ name: "deal" }), []);

  useEffect(() => {
    if (!secondsLeft || isLocked || !isImpatient) return;
    if (!isUrgent) return playSound({ name: "tick" });

    playSound({ name: "hurry" });
    const timer = setTimeout(() => playSound({ name: "hurry" }), HALF_SECOND);
    return () => clearTimeout(timer);
  }, [secondsLeft, isLocked, isImpatient, isUrgent]);

  const paint = useCallback(
    (painter: Painter) => {
      if (!myBack || !rivalBack) return;

      const { layout, now, isStill } = painter;
      const { desk, tick } = layout;
      const exactTimeLeft = isStill ? undefined : roundEndsAt;
      const timeLeftMs =
        secondsLeft === null
          ? null
          : Math.max(
              0,
              exactTimeLeft ? exactTimeLeft - now : secondsLeft * 1000,
            );

      if (hasRivalChosen)
        paintCard({ painter, name: rivalBack, at: layout.rivalSeat });
      else paintEmptySeat({ painter, at: layout.rivalSeat });
      paintHand({
        painter,
        playedMove,
        hoveredMove: isLocked ? null : hoveredMove,
        dealtFor: now - startedAt,
        isUrgent: isUrgent && !isLocked,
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
      if (isLocked) {
        const cheeredFor = played ? now - played.playedAt : CHEER_LENGTH;
        const hop =
          isStill || cheeredFor >= CHEER_LENGTH
            ? 0
            : Math.abs(Math.sin(cheeredFor / 110)) * 9;
        return paintTick({
          painter,
          pose: "happy",
          at: { x: tick.x, y: tick.y - hop },
          ground: tick.y,
          timeLeft: timeLeftMs === null ? 1 : timeLeftMs / ROUND_TIME_MS,
        });
      }
      if (timeLeftMs !== null)
        paintGauge({
          painter,
          at: { x: desk.x + GAUGE.x, y: desk.y + GAUGE.y },
          width: GAUGE.width,
          value: timeLeftMs / ROUND_TIME_MS,
        });
      paintWaitingTick({
        painter,
        timeLeftMs,
        gaze: getTickGaze({
          layout,
          now,
          hoveredMove,
          pointer: pointerRef.current,
        }),
        pokedFor: pokedAt === null ? null : now - pokedAt,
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
      roundEndsAt,
      secondsLeft,
      isUrgent,
      pokedAt,
    ],
  );

  if (!game) return null;

  const hasClock = secondsLeft !== null && !isLocked;

  const playMove = (move: Move) => {
    if (isLocked) return;
    setPlayed({ move, playedAt: performance.now(), isLate: isImpatient });
    mutate({ gameId, move }, { onError: () => setPlayed(null) });
  };

  const followPointer = ({
    clientX,
    clientY,
    currentTarget,
  }: PointerEvent<HTMLElement>) => {
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: (clientX - left) / width,
      y: (clientY - top) / height,
      movedAt: performance.now(),
    };
  };

  const describeTick = () => {
    if (played?.isLate) return "FINALLY!";
    if (isLocked) return hasRivalChosen ? "Nice one." : "Now we wait.";
    if (pokedAt !== null) return "Hey! Pick a CARD.";
    if (hoveredMove && isUrgent) return "YES. THAT ONE. GO.";
    if (hoveredMove) return QUIPS[hoveredMove];
    if (isUrgent) return "PICK. ONE. NOW.";
    if (isImpatient) return "Any day now...";
    return hasRivalChosen ? "They picked. You?" : "Your move!";
  };

  const describeTurn = () => {
    if (hasChosen)
      return playedMove
        ? `You picked ${MOVE_NAMES[playedMove]}. Waiting for ${rival?.name}.`
        : `Waiting for ${rival?.name}.`;
    if (isUrgent) return "Pick one now. 3 seconds left.";
    if (isImpatient) return "Any day now. 7 seconds left.";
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
      onPointerMove={followPointer}
    >
      <p role="status" className="sr-only">
        {describeTurn()}
      </p>
      <h2
        ref={focusOnMount}
        tabIndex={-1}
        className={clsx(
          "absolute bottom-[12.25rem] left-1/2 max-w-[21rem] truncate outline-none",
          hasClock ? "-translate-x-[11rem]" : "-translate-x-1/2",
        )}
      >
        {isLocked ? `Waiting for ${rival?.name}` : "Your move"}
      </h2>
      {hasClock && (
        <p
          aria-hidden
          data-testid="round-clock"
          className={clsx(
            "absolute bottom-[12.25rem] left-1/2 w-8 translate-x-[8.75rem] text-right",
            isUrgent ? "text-peach" : "text-gold",
          )}
        >
          {secondsLeft}
        </p>
      )}
      <MoveButtons
        isDisabled={isLocked}
        onPlay={playMove}
        onHover={setHoveredMove}
      />
      {!isLocked && (
        <HotSpot
          findSpot={({ tick }) => tick}
          aria-label="Poke Tick"
          data-testid="tick-button"
          data-sound="poke"
          className="h-[6.5rem] w-20"
          onClick={pokeTick}
        />
      )}
      <TickLine>{describeTick()}</TickLine>
    </MatchStage>
  );
};
