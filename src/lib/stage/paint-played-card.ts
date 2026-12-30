import type { Move } from "@/@types/game.types";
import { paintCard } from "./paint-card";
import { paintEmptySeat } from "./paint-empty-seat";
import type { Painter, SpriteName } from "./stage.types";
import { getProgress } from "./tween/get-progress";
import { mixPoints } from "./tween/mix-points";

const SLIDE_LENGTH = 420;
const SLIDE_HEIGHT = 30;

type PaintPlayedCardParams = {
  painter: Painter;
  move: Move;
  back: SpriteName;
  playedFor: number;
};

export const paintPlayedCard = ({
  painter,
  move,
  back,
  playedFor,
}: PaintPlayedCardParams) => {
  const { slot, hand } = painter.layout;
  const progress = painter.isStill
    ? 1
    : getProgress({ time: playedFor, from: 0, to: SLIDE_LENGTH });
  const isSliding = progress > 0 && progress < 1;
  const ground = mixPoints({ from: hand[move], to: slot, progress });

  if (progress < 1) paintEmptySeat({ painter, at: slot });
  paintCard({
    painter,
    name: progress < 0.5 ? `card-${move}` : back,
    at: {
      x: ground.x,
      y: ground.y - Math.sin(progress * Math.PI) * SLIDE_HEIGHT,
    },
    scaleX: isSliding ? Math.max(0.12, Math.abs(1 - 2 * progress)) : 1,
    shadowWidth: progress < 1 ? 0 : 54,
  });
};
