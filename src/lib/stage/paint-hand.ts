import type { Move } from "@/@types/game.types";
import { MOVES_OPTIONS } from "@/constants/moves.constants";
import { drawCentredSprite } from "./draw-centred-sprite";
import { paintCard } from "./paint-card";
import { paintPanel } from "./paint-panel";
import type { Painter } from "./stage.types";
import { getProgress } from "./tween/get-progress";
import { mixNumbers } from "./tween/mix-numbers";

const DEAL_GAP = 80;
const DEAL_LENGTH = 250;
const DEAL_DROP = 110;

type PaintHandParams = {
  painter: Painter;
  playedMove: Move | null;
  hoveredMove: Move | null;
  dealtFor: number;
  isUrgent: boolean;
};

export const paintHand = ({
  painter,
  playedMove,
  hoveredMove,
  dealtFor,
  isUrgent,
}: PaintHandParams) => {
  const { context, layout, step, isStill } = painter;
  const shiver = isUrgent && !isStill && step % 4 < 2 ? 1 : 0;

  paintPanel({
    painter,
    at: { x: layout.desk.x + 4, y: layout.desk.y },
    width: 187,
    height: 118,
  });
  MOVES_OPTIONS.forEach((move, index) => {
    if (move === playedMove) return;

    const { x, y } = layout.hand[move];
    const isHovered = move === hoveredMove;
    const from = index * DEAL_GAP;
    const dealt = isStill
      ? 1
      : getProgress({ time: dealtFor, from, to: from + DEAL_LENGTH });
    const drop = mixNumbers({ from: DEAL_DROP, to: 0, progress: dealt });

    context.fillStyle = "rgba(20, 16, 52, 0.5)";
    context.fillRect(x - 26, y - 36 + drop, 56, 78);
    paintCard({
      painter,
      name: `card-${move}`,
      at: { x, y: y + drop - (isHovered ? 3 : 0) - shiver },
      shadowWidth: 0,
    });
    if (isHovered)
      drawCentredSprite({
        painter,
        name: "pointer-down",
        at: { x, y: y - 40 - (step % 6 < 3 ? 0 : 2) },
      });
  });
};
