"use client";

import { SpeechBubble, useStageLayout } from "@/components/atoms/Stage";

const TICK_HEIGHT = 60;

type HostLineProps = { children: string };

export const HostLine = ({ children }: HostLineProps) => {
  const layout = useStageLayout();
  if (!layout) return null;

  const { x, y } = layout.host;
  return <SpeechBubble at={{ x, y: y - TICK_HEIGHT }}>{children}</SpeechBubble>;
};
