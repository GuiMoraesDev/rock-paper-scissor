import { useEffect, useRef } from "react";
import { ROUNDS_OPTIONS } from "@/constants/rounds.constants";
import type { CreateGameSchemaProps } from "@/schemas/createGame/schema";

type Rounds = CreateGameSchemaProps["rounds"];

const ROUND_NOTES: Record<(typeof ROUNDS_OPTIONS)[number], string> = {
  1: "One and done",
  3: "The usual",
  5: "Settle it",
};

type Props = { value: Rounds; onChange: (rounds: Rounds) => void };

export const RoundsPicker = ({ value, onChange }: Props) => {
  const groupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    groupRef.current?.querySelector<HTMLInputElement>(":checked")?.focus();
  }, []);

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-labelledby="rounds-label"
      className="grid grid-cols-3 gap-3"
    >
      {ROUNDS_OPTIONS.map((rounds) => (
        <label
          key={rounds}
          data-testid={`rounds-${rounds}`}
          className="relative grid cursor-pointer content-start justify-items-center gap-1 bg-indigo-light px-0.5 pb-2.5 pt-2 leading-6 shadow-button hover:bg-indigo-hover has-[:checked]:bg-teal has-[:checked]:shadow-button-selected has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cream"
        >
          <input
            type="radio"
            data-sound="tap"
            name="rounds"
            value={rounds}
            checked={value === rounds}
            onChange={() => onChange(rounds)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
          <span className="text-6xl leading-[2.75rem] text-gold">{rounds}</span>
          {ROUND_NOTES[rounds]}
        </label>
      ))}
    </div>
  );
};
