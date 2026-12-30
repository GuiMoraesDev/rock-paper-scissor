import { type ComponentProps, useCallback, useEffect, useState } from "react";
import { MOVE_NAMES } from "@/constants/moves.constants";
import { TICK_PICK } from "@/constants/tick-pick.constants";
import type { SoundCue } from "@/lib/sound/sound-effects";
import { getCardBackSprite } from "@/lib/stage/get-card-back-sprite";
import { paintCard } from "@/lib/stage/paint-card";
import { paintHand } from "@/lib/stage/paint-hand";
import { paintTick } from "@/lib/stage/paint-tick";
import { paintTickPick } from "@/lib/stage/paint-tick-pick";
import type { Fight, Painter } from "@/lib/stage/stage.types";
import { useSoundCues } from "../../hooks/useSoundCues";
import { MatchStage } from "../MatchStage";
import { TickLine } from "../TickLine";

const RING: SoundCue[] = [[0, "ring"]];
const STOMP: SoundCue[] = [
  ...RING,
  [TICK_PICK.leapAt, "jump"],
  [TICK_PICK.stompAt, "stomp"],
];

type Props = Omit<ComponentProps<typeof MatchStage>, "paint"> & {
  move: Fight["mine"];
  isMyPick: boolean;
  startedAt: number;
};

export const TickPickStage = ({
  game,
  playerIndex,
  move,
  isMyPick,
  startedAt,
  children,
  ...props
}: Props) => {
  const [line, setLine] = useState("FINE. I'll do it.");
  const { players } = game;
  const rivalIndex = 1 - playerIndex;
  const myBack = getCardBackSprite({ players, playerIndex });
  const rivalBack = getCardBackSprite({ players, playerIndex: rivalIndex });

  useSoundCues({ startedAt, cues: isMyPick ? STOMP : RING });

  useEffect(() => {
    const elapsed = performance.now() - startedAt;
    const timers = [
      setTimeout(() => setLine(""), TICK_PICK.leapAt - elapsed),
      setTimeout(() => setLine("You're welcome."), TICK_PICK.homeAt - elapsed),
    ];
    return () => timers.forEach(clearTimeout);
  }, [startedAt]);

  const paint = useCallback(
    (painter: Painter) => {
      const { layout, now, step } = painter;

      paintCard({ painter, name: rivalBack, at: layout.rivalSeat });
      paintHand({
        painter,
        playedMove: move,
        hoveredMove: null,
        dealtFor: Number.POSITIVE_INFINITY,
        isUrgent: false,
      });
      if (isMyPick)
        return paintTickPick({
          painter,
          move,
          back: myBack,
          pickedFor: now - startedAt,
        });
      paintCard({ painter, name: myBack, at: layout.slot });
      paintTick({
        painter,
        pose: "angry",
        foot: step % 2,
        at: layout.tick,
        timeLeft: 0,
      });
    },
    [move, isMyPick, startedAt, myBack, rivalBack],
  );

  return (
    <MatchStage game={game} playerIndex={playerIndex} paint={paint} {...props}>
      <p role="status" className="sr-only">
        {isMyPick
          ? `Time's up. Tick picked ${MOVE_NAMES[move]} for you.`
          : `Time's up. Tick picked for ${players[rivalIndex].name}.`}
      </p>
      <TickLine>
        {isMyPick ? line : `Time's up, ${players[rivalIndex].name}!`}
      </TickLine>
      {children}
    </MatchStage>
  );
};
