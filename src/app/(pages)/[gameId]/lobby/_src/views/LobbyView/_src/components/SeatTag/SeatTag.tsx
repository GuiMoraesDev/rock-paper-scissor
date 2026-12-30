"use client";

import type { ComponentProps } from "react";
import { useStageLayout } from "@/components/atoms/Stage";

type Props = ComponentProps<"p"> & {
  seat: "mySeat" | "rivalSeat";
  note?: string;
};

export const SeatTag = ({ seat, note, children, ...props }: Props) => {
  const layout = useStageLayout();
  if (!layout) return null;

  const { x, y } = layout[seat];

  return (
    <p
      role="status"
      className="absolute flex max-w-[15rem] -translate-x-1/2 -translate-y-full whitespace-nowrap bg-ink px-3 pb-1 pt-0.5 shadow-tag wide:max-w-[18rem]"
      style={{
        left: `clamp(7.75rem, ${x / 8}rem, 100% - 9.25rem)`,
        top: `${(y - 44) / 8}rem`,
      }}
      {...props}
    >
      <span className="truncate">{children}</span>
      {note}
    </p>
  );
};
