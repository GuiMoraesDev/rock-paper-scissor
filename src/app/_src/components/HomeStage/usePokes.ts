import { useEffect, useState } from "react";
import { playSound } from "@/lib/sound/play-sound";
import type { TickMood } from "@/lib/stage/paint-home-tick";

const PATIENCE = 1500;
const POP_AT = 700;
const GIFT_AT = 1500;
const POKE_LIMIT = 7;
const RETIRED_LIMIT = 4;

const CALM = { count: 0, at: 0 };

type UsePokesParams = { hasCard: boolean };

export const usePokes = ({ hasCard }: UsePokesParams) => {
  const [{ count, at }, setPokes] = useState(CALM);
  const [mood, setMood] = useState<TickMood>("calm");

  useEffect(() => {
    if (!count) return;
    if (count < POKE_LIMIT) {
      const timer = setTimeout(() => setPokes(CALM), PATIENCE);
      return () => clearTimeout(timer);
    }

    const showGift = () => {
      setMood("gift");
      playSound({ name: "secret" });
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      return showGift();

    setMood("ringing");
    playSound({ name: "ring" });
    const timers = [
      setTimeout(
        () => {
          setMood("popping");
          playSound({ name: "pop" });
        },
        POP_AT - (performance.now() - at),
      ),
      setTimeout(showGift, GIFT_AT - (performance.now() - at)),
    ];
    return () => timers.forEach(clearTimeout);
  }, [count, at]);

  const pokeTick = () =>
    setPokes((current) => {
      if (current.count >= POKE_LIMIT) return current;

      const next = current.count + 1;
      return {
        count: hasCard ? Math.min(next, RETIRED_LIMIT) : next,
        at: performance.now(),
      };
    });

  const calmTick = () => {
    setPokes(CALM);
    setMood("calm");
  };

  return { pokes: count, pokedAt: at, mood, pokeTick, calmTick };
};
