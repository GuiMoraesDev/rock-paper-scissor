"use client";

import type { KeyboardEvent } from "react";
import type { Move } from "@/@types/game.types";
import { useStageLayout } from "@/components/atoms/Stage";
import { MOVE_NAMES, MOVES_OPTIONS } from "@/constants/moves.constants";

const KEY_STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };

const focusNeighbour = (event: KeyboardEvent<HTMLElement>) => {
  const step = KEY_STEPS[event.key];
  if (!step) return;

  event.preventDefault();
  const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
  const current = buttons.findIndex((button) => button.matches(":focus"));
  buttons[(current + step + buttons.length) % buttons.length].focus();
};

type Props = {
  isDisabled: boolean;
  onPlay: (move: Move) => void;
  onHover: (move: Move | null) => void;
};

export const MoveButtons = ({ isDisabled, onPlay, onHover }: Props) => {
  const layout = useStageLayout();
  if (!layout) return null;

  return (
    <fieldset aria-label="Your cards" onKeyDown={focusNeighbour}>
      {MOVES_OPTIONS.map((move) => (
        <button
          key={move}
          type="button"
          data-testid={`move-${move}`}
          data-sound="pick"
          aria-label={MOVE_NAMES[move]}
          disabled={isDisabled}
          onClick={() => onPlay(move)}
          onPointerEnter={() => onHover(move)}
          onPointerLeave={() => onHover(null)}
          onFocus={() => onHover(move)}
          onBlur={() => onHover(null)}
          className="absolute h-[10.5rem] w-28 -translate-x-1/2 -translate-y-1/2 disabled:cursor-not-allowed"
          style={{
            left: `${layout.hand[move].x / 8}rem`,
            top: `${layout.hand[move].y / 8}rem`,
          }}
        />
      ))}
    </fieldset>
  );
};
