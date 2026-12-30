import clsx from "clsx";
import type { ComponentProps } from "react";
import { Window } from "@/components/atoms/Window";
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
};

export const ResultWindow = ({
  title,
  line,
  outcome,
  children,
  ...props
}: Props) => (
  <Window
    className="absolute inset-x-2 bottom-2 z-10 grid gap-2.5 text-center wide:inset-x-auto wide:left-1/2 wide:w-[28.75rem] wide:-translate-x-1/2"
    {...props}
  >
    <div role="status" className="grid gap-1.5">
      <h2
        data-testid="game-result"
        className={clsx("text-6xl leading-[2.875rem]", TITLE_COLOURS[outcome])}
      >
        {title}
      </h2>
      <p className="whitespace-pre-line text-balance">{line}</p>
    </div>
    {children}
  </Window>
);
