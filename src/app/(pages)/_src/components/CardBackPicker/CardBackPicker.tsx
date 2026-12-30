"use client";

import { Button } from "@/components/atoms/Button";
import { useStageLayout } from "@/components/atoms/Stage";
import type { CardBack } from "@/constants/card-backs.constants";

const TURNS = [
  { by: -1, label: "Previous card back", position: "-left-[6.75rem]" },
  { by: 1, label: "Next card back", position: "left-16" },
] as const;

type Props = {
  cardBack: CardBack;
  onTurn: (turn: { by: 1 | -1 }) => void;
};

export const CardBackPicker = ({ cardBack, onTurn }: Props) => {
  const layout = useStageLayout();
  if (!layout) return null;

  const { x, y } = layout.mySeat;

  return (
    <fieldset
      aria-label="Your card back"
      className="absolute"
      style={{ left: `${x / 8}rem`, top: `${y / 8}rem` }}
    >
      {TURNS.map(({ by, label, position }) => (
        <Button
          key={by}
          size="icon"
          data-sound="flip"
          aria-label={label}
          className={`absolute -top-6 ${position}`}
          onClick={() => onTurn({ by })}
        >
          <span
            className={`size-8 bg-[url(/art/classic/pointer-right.png)] bg-contain [image-rendering:pixelated] ${by < 0 ? "-scale-x-100" : ""}`}
          />
        </Button>
      ))}
      <output className="absolute -left-[6.75rem] top-[5.75rem] whitespace-nowrap bg-ink px-3 pb-1 pt-0.5 shadow-tag wide:-right-[4.5rem] wide:left-auto">
        {cardBack.name}
      </output>
    </fieldset>
  );
};
