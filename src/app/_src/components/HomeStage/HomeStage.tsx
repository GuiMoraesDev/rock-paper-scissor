"use client";

import type { ReactNode } from "react";
import { Stage } from "@/components/atoms/Stage";
import { paintActor } from "@/lib/stage/paint-actor";
import { paintTick } from "@/lib/stage/paint-tick";
import type { Painter } from "@/lib/stage/stage.types";

const CHEER_STEPS = 14;
const FIGHTERS = ["paper", "rock", "scissors"] as const;
const CHEER_ORDER = ["rock", "paper", "scissors", "tick"] as const;

const paintCast = (painter: Painter) => {
  const { cast } = painter.layout;
  const cheering =
    CHEER_ORDER[Math.floor(painter.step / CHEER_STEPS) % CHEER_ORDER.length];

  FIGHTERS.forEach((name, index) => {
    paintActor({
      painter,
      name: cheering === name ? `${name}-win` : name,
      at: cast[name],
      delay: index * 2,
      isFlipped: name === "scissors",
    });
  });

  paintTick({
    painter,
    pose: cheering === "tick" ? "happy" : "calm",
    at: cast.tick,
    gaze: { x: Math.sin(painter.step / 9), y: 0.2 },
  });
};

type Props = { children: ReactNode };

export const HomeStage = ({ children }: Props) => (
  <Stage scene="home" paint={paintCast}>
    {children}
  </Stage>
);
