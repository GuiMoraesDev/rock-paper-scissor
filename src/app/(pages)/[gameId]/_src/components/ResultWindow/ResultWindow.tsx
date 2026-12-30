import clsx from "clsx";
import { type ComponentProps, useEffect, useId } from "react";
import { Window } from "@/components/atoms/Window";
import { playSound } from "@/lib/sound/play-sound";
import type { SoundName } from "@/lib/sound/sound-effects";
import type { Outcome } from "@/lib/stage/stage.types";
import { focusOnMount } from "@/utils/focus-on-mount";

const TITLE_COLOURS: Record<Outcome, string> = {
  win: "text-gold",
  lose: "text-peach",
  draw: "text-soft",
};

type Props = ComponentProps<typeof Window> & {
  title: string;
  line: string;
  outcome: Outcome;
  sound: SoundName;
};

export const ResultWindow = ({
  title,
  line,
  outcome,
  sound,
  children,
  ...props
}: Props) => {
  const lineId = useId();

  useEffect(() => playSound({ name: sound }), [sound]);

  return (
    <Window
      className="absolute inset-x-2 bottom-2 z-10 grid gap-2.5 text-center wide:inset-x-auto wide:left-1/2 wide:w-[28.75rem] wide:-translate-x-1/2"
      {...props}
    >
      <div className="grid gap-1.5">
        <h2
          ref={focusOnMount}
          tabIndex={-1}
          aria-describedby={lineId}
          data-testid="game-result"
          className={clsx(
            "text-6xl leading-[2.875rem] outline-none",
            TITLE_COLOURS[outcome],
          )}
        >
          {title}
        </h2>
        <p id={lineId} className="whitespace-pre-line text-balance">
          {line}
        </p>
      </div>
      {children}
    </Window>
  );
};
