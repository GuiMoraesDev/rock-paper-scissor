"use client";

import type { StagePoint } from "@/lib/stage/arrange-stage";
import { useStageLayout } from "./Stage";

type SpeechBubbleProps = { at: StagePoint; children: string };

export const SpeechBubble = ({ at, children }: SpeechBubbleProps) => {
  const layout = useStageLayout();
  if (!layout) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute"
      style={{ left: `${at.x / 8}rem`, top: `${at.y / 8 - 0.75}rem` }}
    >
      <p
        className="absolute bottom-0 whitespace-nowrap bg-parchment px-3 pb-1.5 pt-1 text-ink shadow-bubble [text-shadow:none]"
        style={{
          transform: `translateX(clamp(${0.625 - at.x / 8}rem, -50%, ${(layout.width - at.x) / 8 - 0.625}rem - 100%))`,
        }}
      >
        {children}
      </p>
      <span className="absolute -left-1.5 top-0 size-3 bg-ink [clip-path:polygon(0_0,100%_0,100%_50%,83%_50%,83%_83%,67%_83%,67%_100%,33%_100%,33%_83%,17%_83%,17%_50%,0_50%)] before:absolute before:inset-x-0.5 before:top-0 before:h-1 before:bg-parchment" />
    </div>
  );
};
