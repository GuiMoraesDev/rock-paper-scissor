import type { Outcome } from "../stage.types";

type GetFightLengthParams = { outcome: Outcome };

export const getFightLength = ({ outcome }: GetFightLengthParams) =>
  outcome === "draw" ? 4400 : 3900;
