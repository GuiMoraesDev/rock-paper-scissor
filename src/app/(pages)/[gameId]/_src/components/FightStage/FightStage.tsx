"use client";

import clsx from "clsx";
import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { GameState, RoundResult } from "@/@types/game.types";
import { useArtStyle } from "@/components/atoms/Stage";
import { Window } from "@/components/atoms/Window";
import type { ArtStyle } from "@/constants/art-styles.constants";
import { MOVE_NAMES } from "@/constants/moves.constants";
import { TICK_PICK } from "@/constants/tick-pick.constants";
import { getFightCues } from "@/lib/sound/get-fight-cues";
import { getFightLength } from "@/lib/stage/fight/get-fight-length";
import { paintFight } from "@/lib/stage/fight/paint-fight";
import { paintMatchEnd } from "@/lib/stage/fight/paint-match-end";
import { getCardBackSprite } from "@/lib/stage/get-card-back-sprite";
import type { Fight, Outcome, Painter } from "@/lib/stage/stage.types";
import { useSoundCues } from "../../hooks/useSoundCues";
import { useGameSSE } from "../../providers/GameSSEProvider";
import { describeFight } from "../../utils/describe-fight";
import { getFight } from "../../utils/get-fight";
import { MatchStage } from "../MatchStage";
import { TickPickStage } from "../TickPickStage";

const REVEAL_AT = 700;
const FINISHER_AT = 2900;

type NameFinisherParams = { fight: Fight; artStyle: ArtStyle };

const nameFinisher = ({ fight, artStyle }: NameFinisherParams) => {
  if (fight.outcome === "draw") return artStyle.draws[fight.mine];

  return artStyle.finishers[fight.outcome === "win" ? fight.mine : fight.rival];
};

type GetScoresBeforeParams = { game: GameState; roundResult: RoundResult };

const getScoresBefore = ({ game, roundResult }: GetScoresBeforeParams) =>
  game.players.map(({ score }, index) =>
    roundResult.winner === `player${index + 1}` ? score - 1 : score,
  );

type FighterLabelProps = ComponentProps<"p"> & { name: string; move: string };

const FighterLabel = ({
  name,
  move,
  className,
  ...props
}: FighterLabelProps) => (
  <p
    className={clsx(
      "absolute flex justify-between gap-3",
      "inset-x-[2.125rem] wide:inset-x-auto wide:bottom-[3.75rem] wide:left-1/2 wide:w-[20.125rem]",
      className,
    )}
    {...props}
  >
    <span className="truncate">{name}</span>
    <span className="text-soft">{move}</span>
  </p>
);

type Beat = "picking" | "hidden" | "revealed" | "finisher" | "over";

type FightResult = Pick<Fight, "outcome"> & {
  line: string;
  isFullLength: boolean;
};

type Props = {
  game: GameState;
  playerIndex: number;
  roundResult: RoundResult;
  matchOutcome?: Outcome;
  children: (result: FightResult) => ReactNode;
} & Omit<ComponentProps<"main">, "children">;

export const FightStage = ({
  game,
  playerIndex,
  roundResult,
  matchOutcome = "draw",
  children,
  ...props
}: Props) => {
  const { fightStartedAt } = useGameSSE();
  const artStyle = useArtStyle();
  const isPickedByTick = Boolean(roundResult.pickedByTick?.[playerIndex]);
  const [beat, setBeat] = useState<Beat>(() => {
    if (fightStartedAt === null) return "over";
    return performance.now() < fightStartedAt ? "picking" : "hidden";
  });
  const [isFullLength, setIsFullLength] = useState(fightStartedAt === null);
  const fight = getFight({ roundResult, playerIndex });
  const { mine, rival, outcome } = fight;
  const { players } = game;
  const myBack = getCardBackSprite({ players, playerIndex });
  const rivalBack = getCardBackSprite({
    players,
    playerIndex: 1 - playerIndex,
  });
  const length = getFightLength({ outcome });
  const isOver = beat === "over";
  const cues = useMemo(
    () => getFightCues({ fight: { mine, rival, outcome }, artStyle }),
    [mine, rival, outcome, artStyle],
  );
  useSoundCues({ startedAt: isOver ? null : fightStartedAt, cues });

  useEffect(() => {
    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isStill) setBeat("over");
    if (fightStartedAt === null) return;

    const elapsed = performance.now() - fightStartedAt;

    const advanceTo = (next: Beat) =>
      setBeat((current) => (current === "over" ? current : next));
    const timers = [
      setTimeout(() => advanceTo("hidden"), -elapsed),
      setTimeout(() => advanceTo("revealed"), REVEAL_AT - elapsed),
      setTimeout(() => advanceTo("finisher"), FINISHER_AT - elapsed),
      setTimeout(() => {
        setBeat("over");
        setIsFullLength(true);
      }, length - elapsed),
    ];
    return () => timers.forEach(clearTimeout);
  }, [length, fightStartedAt]);

  const paint = useCallback(
    (painter: Painter) => {
      const fight = { mine, rival, outcome };
      if (isOver && matchOutcome !== "draw")
        return paintMatchEnd({ painter, fight, matchOutcome });

      const elapsed = painter.now - (fightStartedAt ?? 0);
      paintFight({
        painter,
        fight,
        elapsed: isOver ? Math.max(elapsed, length + 100) : elapsed,
        myBack,
        rivalBack,
      });
    },
    [
      fightStartedAt,
      mine,
      rival,
      outcome,
      isOver,
      length,
      myBack,
      rivalBack,
      matchOutcome,
    ],
  );

  const skipButton = (
    <button
      type="button"
      aria-label="Skip the fight"
      data-testid="skip-fight-button"
      className="absolute inset-0 -outline-offset-8"
      onClick={() => setBeat("over")}
    />
  );
  const scoresBefore = getScoresBefore({ game, roundResult });

  if (beat === "picking" && fightStartedAt !== null)
    return (
      <TickPickStage
        game={game}
        playerIndex={playerIndex}
        scores={scoresBefore}
        move={mine}
        isMyPick={isPickedByTick}
        startedAt={fightStartedAt - TICK_PICK.endAt}
        {...props}
      >
        {skipButton}
      </TickPickStage>
    );

  return (
    <MatchStage
      game={game}
      playerIndex={playerIndex}
      scores={isOver ? undefined : scoresBefore}
      paint={paint}
      place="fight"
      {...props}
    >
      {isOver ? (
        children({
          outcome,
          line: describeFight({ fight, isPickedByTick, artStyle }),
          isFullLength,
        })
      ) : (
        <>
          {skipButton}
          {beat === "finisher" && (
            <Window
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-20 -translate-x-1/2 whitespace-nowrap px-2.5 pb-0.5 pt-0"
            >
              {nameFinisher({ fight, artStyle })}
            </Window>
          )}
          <FighterLabel
            name={game.players[1 - playerIndex]?.name}
            move={beat === "hidden" ? "?" : MOVE_NAMES[rival]}
            className="bottom-[6.5rem] wide:translate-x-[6.125rem]"
          />
          <FighterLabel
            name={game.players[playerIndex]?.name}
            move={MOVE_NAMES[mine]}
            className="bottom-[3.125rem] wide:-translate-x-[26.75rem]"
          />
        </>
      )}
    </MatchStage>
  );
};
