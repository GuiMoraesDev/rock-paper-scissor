import { useEffect } from "react";
import { playSound } from "@/lib/sound/play-sound";
import type { SoundCue } from "@/lib/sound/sound-effects";

const LATEST_DELAY = 300;

type UseSoundCuesParams = {
  startedAt: number | null;
  cues: readonly SoundCue[];
};

export const useSoundCues = ({ startedAt, cues }: UseSoundCuesParams) => {
  useEffect(() => {
    if (startedAt === null) return;

    const elapsed = performance.now() - startedAt;
    const timers = cues
      .filter(([at]) => at > elapsed - LATEST_DELAY)
      .map(([at, name]) => setTimeout(() => playSound({ name }), at - elapsed));
    return () => timers.forEach(clearTimeout);
  }, [startedAt, cues]);
};
