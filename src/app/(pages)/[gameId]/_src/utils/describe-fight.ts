import { DRAW_LINES, WIN_LINES } from "@/constants/fight-copy.constants";
import type { Fight } from "@/lib/stage/stage.types";

type DescribeFightParams = { fight: Fight; isPickedByTick: boolean };

export const describeFight = ({
  fight: { mine, rival, outcome },
  isPickedByTick,
}: DescribeFightParams) => {
  const line =
    outcome === "draw"
      ? DRAW_LINES[mine]
      : WIN_LINES[outcome === "win" ? mine : rival];

  return isPickedByTick ? `Tick picked. ${line}` : line;
};
