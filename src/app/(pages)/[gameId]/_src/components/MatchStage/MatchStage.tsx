"use client";

import clsx from "clsx";
import type { ComponentProps } from "react";
import type { GameState } from "@/@types/game.types";
import { Stage } from "@/components/atoms/Stage";
import { Window } from "@/components/atoms/Window";
import { getRoundScene } from "@/lib/stage/get-round-scene";
import { ReactionBubbles, type ReactionPlace } from "../ReactionBubbles";
import { ReactionPicker } from "../ReactionPicker";

type Seat = { name: string; score: number; isMine: boolean };

const PlayerScore = ({ name, score, isMine }: Seat) => (
  <p
    className={clsx(
      "flex min-w-0 items-center gap-2",
      !isMine && "flex-row-reverse",
    )}
  >
    <span
      aria-hidden
      className={clsx(
        "size-2.5 shrink-0 shadow-button-disabled",
        isMine ? "bg-mint" : "bg-lilac",
      )}
    />
    <span className="truncate">{name}</span>
    <span className="text-gold">{score}</span>
  </p>
);

type Props = Omit<ComponentProps<typeof Stage>, "scene"> & {
  game: GameState;
  playerIndex: number;
  scores?: number[];
  place?: ReactionPlace;
};

export const MatchStage = ({
  game,
  playerIndex,
  scores = game.players.map(({ score }) => score),
  place = "table",
  children,
  ...props
}: Props) => {
  const rivalIndex = 1 - playerIndex;

  return (
    <Stage
      scene={getRoundScene({ rounds: game.rounds, round: game.currentRound })}
      {...props}
    >
      <Window
        asChild
        className="absolute inset-x-2 top-2 z-10 grid h-[3.75rem] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-1.5 py-0 wide:inset-x-auto wide:left-1/2 wide:w-[min(47.5rem,100%-9.375rem)] wide:-translate-x-1/2"
      >
        <header>
          <PlayerScore
            name={game.players[playerIndex]?.name}
            score={scores[playerIndex]}
            isMine
          />
          <p className="text-soft">
            <span className="sr-only">
              Round {game.currentRound} of {game.rounds}
            </span>
            <span aria-hidden>
              {game.currentRound}/{game.rounds}
            </span>
          </p>
          <PlayerScore
            name={game.players[rivalIndex]?.name}
            score={scores[rivalIndex]}
            isMine={false}
          />
        </header>
      </Window>
      {children}
      <ReactionPicker />
      <ReactionBubbles place={place} />
    </Stage>
  );
};
