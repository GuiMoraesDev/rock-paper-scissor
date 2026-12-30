import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { SoundCue } from "@/lib/sound/sound-effects";
import { useSoundCues } from "./useSoundCues";

const playSound = vi.hoisted(() => vi.fn());

vi.mock("@/lib/sound/play-sound", () => ({ playSound }));

const CUES: SoundCue[] = [
  [0, "flip"],
  [1000, "jump"],
  [2000, "land"],
];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it("plays only the cues still ahead and stops when the fight is skipped", () => {
  const { rerender } = renderHook(useSoundCues, {
    initialProps: {
      startedAt: (performance.now() - 500) as number | null,
      cues: CUES,
    },
  });

  vi.advanceTimersByTime(500);
  expect(playSound.mock.calls).toEqual([[{ name: "jump" }]]);

  rerender({ startedAt: null, cues: CUES });
  vi.advanceTimersByTime(5000);
  expect(playSound).toHaveBeenCalledOnce();
});
