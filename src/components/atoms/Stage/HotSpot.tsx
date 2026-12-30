"use client";

import clsx from "clsx";
import type { ComponentProps } from "react";
import type { StageLayout, StagePoint } from "@/lib/stage/arrange-stage";
import { useStageLayout } from "./Stage";

type Props = ComponentProps<"button"> & {
  findSpot: (layout: StageLayout) => StagePoint;
};

export const HotSpot = ({ findSpot, className, ...props }: Props) => {
  const layout = useStageLayout();
  if (!layout) return null;

  const { x, y } = findSpot(layout);
  return (
    <button
      type="button"
      className={clsx("absolute -translate-x-1/2 -translate-y-full", className)}
      style={{ left: `${x / 8}rem`, top: `${y / 8}rem` }}
      {...props}
    />
  );
};
