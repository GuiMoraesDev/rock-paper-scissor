import type { ArtStyle } from "@/constants/art-styles.constants";
import type { Fight } from "@/lib/stage/stage.types";

type DescribeFightParams = {
  fight: Fight;
  isPickedByTick: boolean;
  artStyle: ArtStyle;
};

export const describeFight = ({
  fight: { mine, rival, outcome },
  isPickedByTick,
  artStyle: { drawLines, winLines },
}: DescribeFightParams) => {
  const line =
    outcome === "draw"
      ? drawLines[mine]
      : winLines[outcome === "win" ? mine : rival];

  return isPickedByTick ? `Tick picked. ${line}` : line;
};
