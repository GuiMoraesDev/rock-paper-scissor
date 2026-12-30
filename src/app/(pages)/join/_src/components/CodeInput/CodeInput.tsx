import clsx from "clsx";
import type { ComponentProps } from "react";
import { GAME_CODE_LENGTH } from "@/utils/format-game-code";

const CELLS = Array.from({ length: GAME_CODE_LENGTH }, (_, index) => index);

type Props = Omit<ComponentProps<"input">, "value"> & { value: string };

export const CodeInput = ({ value, ...props }: Props) => {
  const isInvalid = props["aria-invalid"] === true;
  const activeCell = Math.min(value.length, GAME_CODE_LENGTH - 1);

  return (
    <div className="relative grid grid-cols-6 gap-2">
      <input
        type="text"
        value={value}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="peer absolute inset-0 z-10 size-full cursor-text opacity-0"
        {...props}
      />
      {CELLS.map((cell) => (
        <span
          key={cell}
          aria-hidden
          className={clsx(
            "h-16 bg-parchment text-6xl leading-[3.5rem] text-ink [text-shadow:none]",
            isInvalid ? "shadow-field-invalid" : "shadow-field",
            cell === activeCell && "peer-focus:shadow-field-active",
          )}
        >
          {value[cell]}
        </span>
      ))}
    </div>
  );
};
