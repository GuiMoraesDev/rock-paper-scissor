import type { ComponentProps } from "react";

type Props = ComponentProps<"input">;

export const TimerToggle = (props: Props) => (
  <label className="relative flex cursor-pointer items-center justify-center gap-3 bg-indigo-light px-3 pb-2 pt-1.5 leading-6 shadow-button hover:bg-indigo-hover has-[:checked]:bg-teal has-[:checked]:shadow-button-selected has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cream">
    <input
      type="checkbox"
      data-testid="timer-toggle"
      className="peer absolute inset-0 size-full cursor-pointer opacity-0"
      {...props}
    />
    <span
      aria-hidden
      className="grid size-6 place-items-center bg-parchment shadow-field after:size-3 peer-checked:after:bg-ink"
    />
    15-second timer
  </label>
);
