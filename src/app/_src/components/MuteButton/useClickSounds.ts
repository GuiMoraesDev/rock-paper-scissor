import { useEffect } from "react";
import { playSound, wakeAudio } from "@/lib/sound/play-sound";
import type { SoundName } from "@/lib/sound/sound-effects";

const playClickSound = ({ target }: MouseEvent) => {
  if (!(target instanceof Element)) return;

  const source = target.closest<HTMLElement>(
    "[data-sound]:not([aria-disabled=true])",
  );
  if (source) playSound({ name: source.dataset.sound as SoundName });
};

export const useClickSounds = () => {
  useEffect(() => {
    window.addEventListener("keydown", wakeAudio, true);
    window.addEventListener("click", wakeAudio, true);
    window.addEventListener("click", playClickSound);

    return () => {
      window.removeEventListener("keydown", wakeAudio, true);
      window.removeEventListener("click", wakeAudio, true);
      window.removeEventListener("click", playClickSound);
    };
  }, []);
};
