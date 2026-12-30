import clsx from "clsx";
import type { ComponentProps } from "react";
import { Window } from "@/components/atoms/Window";

type Props = ComponentProps<typeof Window>;

export const StageWindow = ({ className, ...props }: Props) => (
  <Window
    data-mute-place="bottom"
    className={clsx(
      "absolute inset-x-2 top-2 z-10 grid gap-2.5 text-center",
      "wide:inset-x-auto wide:bottom-2 wide:left-1/2 wide:top-auto wide:w-[31.25rem] wide:-translate-x-1/2",
      className,
    )}
    {...props}
  />
);
