import { useEffect, useState } from "react";
import { useGameSSE } from "../../../_src/providers/GameSSEProvider";

type CountSecondsParams = { endsAt: number | undefined };

const countSeconds = ({ endsAt = 0 }: CountSecondsParams) =>
  Math.max(0, Math.ceil((endsAt - performance.now()) / 1000));

export const useSecondsLeft = (): number | null => {
  const { roundEndsAt } = useGameSSE();
  const [secondsLeft, setSecondsLeft] = useState(() =>
    countSeconds({ endsAt: roundEndsAt }),
  );

  useEffect(() => {
    if (roundEndsAt === undefined) return;

    const total = countSeconds({ endsAt: roundEndsAt });
    setSecondsLeft(total);
    const timers = Array.from({ length: total }, (_, second) =>
      setTimeout(
        () => setSecondsLeft(second),
        roundEndsAt - second * 1000 - performance.now(),
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [roundEndsAt]);

  return roundEndsAt === undefined ? null : secondsLeft;
};
