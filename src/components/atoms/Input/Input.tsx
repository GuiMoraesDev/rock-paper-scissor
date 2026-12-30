import type { ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

type Props = ComponentProps<"input">;

export const Input = ({ className, ...props }: Props) => (
  <input
    type="text"
    className={twMerge(
      "h-14 w-full rounded-none bg-parchment px-3 pb-0.5 text-center text-ink shadow-field [text-shadow:none]",
      "focus:shadow-field-active focus:outline-none aria-[invalid=true]:shadow-field-invalid",
      "disabled:opacity-60",
      className,
    )}
    {...props}
  />
);
