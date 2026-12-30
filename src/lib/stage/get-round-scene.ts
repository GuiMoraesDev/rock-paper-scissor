import type { StageScene } from "./stage.types";

const DAY_PLANS: Record<number, StageScene[]> = {
  1: ["dusk"],
  3: ["day", "dusk", "night"],
  5: ["day", "day", "dusk", "dusk", "night"],
};

type GetRoundSceneParams = { rounds: number; round: number };

export const getRoundScene = ({
  rounds,
  round,
}: GetRoundSceneParams): StageScene => DAY_PLANS[rounds]?.[round - 1] ?? "dusk";
