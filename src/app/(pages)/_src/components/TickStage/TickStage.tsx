"use client";

import type { ReactNode } from "react";
import { useCallback } from "react";
import { SpeechBubble, Stage, useStageLayout } from "@/components/atoms/Stage";
import type { CardBack } from "@/constants/card-backs.constants";
import type { StageLayout } from "@/lib/stage/arrange-stage";
import { paintCard } from "@/lib/stage/paint-card";
import { paintEmptySeat } from "@/lib/stage/paint-empty-seat";
import { paintTick } from "@/lib/stage/paint-tick";
import type { Painter } from "@/lib/stage/stage.types";

const TICK_HEIGHT = 60;

type FindTickParams = { layout: StageLayout; hasCard: boolean };

const findTick = ({ layout, hasCard }: FindTickParams) =>
  hasCard ? layout.host : { ...layout.host, x: Math.floor(layout.width / 2) };

type TickLineProps = { line: string; hasCard: boolean };

const TickLine = ({ line, hasCard }: TickLineProps) => {
  const layout = useStageLayout();
  if (!layout) return null;

  const { x, y } = findTick({ layout, hasCard });
  return <SpeechBubble at={{ x, y: y - TICK_HEIGHT }}>{line}</SpeechBubble>;
};

type Props = {
  line: string;
  isUpset?: boolean;
  cardBack?: CardBack;
  children: ReactNode;
};

export const TickStage = ({
  line,
  isUpset = false,
  cardBack,
  children,
}: Props) => {
  const paint = useCallback(
    (painter: Painter) => {
      const { layout } = painter;

      if (cardBack) {
        paintCard({
          painter,
          name: `back-${cardBack.id}`,
          at: layout.mySeat,
        });
        if (layout.isWide) paintEmptySeat({ painter, at: layout.rivalSeat });
      }
      paintTick({
        painter,
        pose: isUpset ? "cross" : "calm",
        at: findTick({ layout, hasCard: Boolean(cardBack) }),
        gaze: { x: cardBack ? -0.7 : 0, y: layout.isWide ? 0.8 : -0.8 },
      });
    },
    [cardBack, isUpset],
  );

  return (
    <Stage scene="night" paint={paint}>
      {children}
      <TickLine line={line} hasCard={Boolean(cardBack)} />
    </Stage>
  );
};
