import { paintFighter } from "../paint-fighter";
import type { Fight, Outcome, Painter } from "../stage.types";
import { paintDizzyStars } from "./paint-dizzy-stars";

const PHONE_LIFT = 40;
const BOUNCE = 4;
const HEAD_HEIGHT = 52;

type PaintMatchEndParams = {
  painter: Painter;
  fight: Fight;
  matchOutcome: Exclude<Outcome, "draw">;
};

export const paintMatchEnd = ({
  painter,
  fight,
  matchOutcome,
}: PaintMatchEndParams) => {
  const { layout, step, now, isStill } = painter;
  const { origin, mine, rival } = layout.fight;
  const lift = layout.isWide ? 0 : PHONE_LIFT;
  const seats = [
    { move: fight.rival, seat: rival, hasWon: matchOutcome === "lose" },
    { move: fight.mine, seat: mine, hasWon: matchOutcome === "win" },
  ];

  for (const { move, seat, hasWon } of seats) {
    const at = { x: origin.x + seat.x, y: origin.y + seat.y - lift };
    const bounce = hasWon && !isStill && step % 6 >= 3 ? BOUNCE : 0;
    paintFighter({
      painter,
      name: hasWon ? `${move}-win` : `${move}-lose`,
      at: { x: at.x, y: at.y - bounce },
      ground: at.y,
    });
    if (!hasWon)
      paintDizzyStars({
        painter,
        at: { x: at.x, y: at.y - HEAD_HEIGHT },
        time: isStill ? 0 : now,
      });
  }
};
