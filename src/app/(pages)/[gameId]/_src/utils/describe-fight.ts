import { DRAW_LINES, WIN_LINES } from "@/constants/fight-copy.constants";
import type { Fight } from "@/lib/stage/stage.types";

export const describeFight = ({ mine, rival, outcome }: Fight) => {
  if (outcome === "draw") return DRAW_LINES[mine];

  return WIN_LINES[outcome === "win" ? mine : rival];
};
