import { drawCentredSprite } from "../draw-centred-sprite";
import { getProgress } from "../tween/get-progress";
import { mixPoints } from "../tween/mix-points";
import type { FightFrame } from "./fight.types";
import { paintWord } from "./paint-word";

const DELAYS = [0, 0.3];
const HEIGHTS = { rival: 26, mine: 16 };

export const paintShots = ({ painter, time }: FightFrame) => {
  const { mine, rival } = painter.layout.fight;
  const volley = getProgress({ time, from: 1420, to: 1800 }) * 1.3;

  for (const delay of DELAYS) {
    const flight = volley - delay;
    if (flight <= 0 || flight >= 1) continue;

    const progress = 0.2 + flight * 0.6;
    const fromRival = mixPoints({ from: rival, to: mine, progress });
    const fromMe = mixPoints({ from: mine, to: rival, progress });
    drawCentredSprite({
      painter,
      name: "shot",
      at: { x: fromRival.x, y: fromRival.y - HEIGHTS.rival },
    });
    drawCentredSprite({
      painter,
      name: "shot",
      at: { x: fromMe.x, y: fromMe.y - HEIGHTS.mine },
    });
  }
  paintWord({ painter, word: "word-pew-pew", x: 98, y: 128 });
};
