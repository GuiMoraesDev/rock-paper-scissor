import { useEffect, useState } from "react";

const POKE_LENGTH = 1200;

export const usePoke = () => {
  const [pokedAt, setPokedAt] = useState<number | null>(null);

  useEffect(() => {
    if (pokedAt === null) return;

    const timer = setTimeout(() => setPokedAt(null), POKE_LENGTH);
    return () => clearTimeout(timer);
  }, [pokedAt]);

  return { pokedAt, pokeTick: () => setPokedAt(performance.now()) };
};
