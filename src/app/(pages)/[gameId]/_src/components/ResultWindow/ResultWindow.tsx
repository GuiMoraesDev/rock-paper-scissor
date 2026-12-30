import clsx from "clsx";
import { type ComponentProps, useEffect } from "react";
import { Window } from "@/components/atoms/Window";
import { playSound } from "@/lib/sound/play-sound";
import type { SoundName } from "@/lib/sound/sound-effects";
import type { Outcome } from "@/lib/stage/stage.types";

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
  useEffect(() => playSound({ name: sound }), [sound]);

  return (
    <Window
      className="absolute inset-x-2 bottom-2 z-10 grid gap-2.5 text-center wide:inset-x-auto wide:left-1/2 wide:w-[28.75rem] wide:-translate-x-1/2"
      {...props}
    >
      <div role="status" className="grid gap-1.5">
        <h2
          data-testid="game-result"
          className={clsx(
            "text-6xl leading-[2.875rem]",
            TITLE_COLOURS[outcome],
          )}
        >
          {title}
        </h2>
        <p className="whitespace-pre-line text-balance">{line}</p>
      </div>
      {children}
    </Window>
  );
};
