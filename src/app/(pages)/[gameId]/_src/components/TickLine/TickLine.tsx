import { SpeechBubble, useStageLayout } from "@/components/atoms/Stage";

const TICK_HEIGHT = 60;
const DESK_EDGE = 196;

type Props = { children: string };

export const TickLine = ({ children }: Props) => {
  const layout = useStageLayout();
  if (!layout || !children) return null;

  const { tick, desk, isWide } = layout;
  return (
    <SpeechBubble
      at={{ x: tick.x, y: tick.y - TICK_HEIGHT }}
      minX={isWide ? desk.x + DESK_EDGE : undefined}
    >
      {children}
    </SpeechBubble>
  );
};
