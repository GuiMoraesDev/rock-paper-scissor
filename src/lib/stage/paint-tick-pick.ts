import type { Move } from "@/@types/game.types";
import { TICK_PICK } from "@/constants/tick-pick.constants";
import { drawCentredSprite } from "./draw-centred-sprite";
import { paintHit } from "./fight/paint-hit";
import { paintWord } from "./fight/paint-word";
import { paintCard } from "./paint-card";
import { paintEmptySeat } from "./paint-empty-seat";
import { paintPlayedCard } from "./paint-played-card";
import { paintTick } from "./paint-tick";
import type { Painter, SpriteName } from "./stage.types";
import { getProgress } from "./tween/get-progress";
import { mixPoints } from "./tween/mix-points";

const SQUASH_UNTIL = 1300;
const CARD_TOP = 40;

type PaintTickPickParams = {
  painter: Painter;
  move: Move;
  back: SpriteName;
  pickedFor: number;
};

const paintStomp = ({ painter, move, pickedFor }: PaintTickPickParams) => {
  const { slot, hand } = painter.layout;
  const { x, y } = hand[move];
  const isSquashed = pickedFor < SQUASH_UNTIL;
  const feet = y - CARD_TOP + (isSquashed ? 26 : 4);
  const burst = getProgress({
    time: pickedFor,
    from: TICK_PICK.stompAt,
    to: TICK_PICK.returnAt,
  });

  paintEmptySeat({ painter, at: slot });
  paintCard({
    painter,
    name: `card-${move}`,
    at: { x, y: y + (isSquashed ? 12 : 0) },
    scaleX: isSquashed ? 1.12 : 1,
    scaleY: isSquashed ? 0.7 : 1,
    shadowWidth: 0,
  });
  paintHit({
    painter,
    at: { x, y: feet - 6 },
    age: pickedFor - TICK_PICK.stompAt,
  });
  paintTick({
    painter,
    pose: "stomp",
    at: { x, y: feet },
    timeLeft: 0,
    scaleX: isSquashed ? 1.12 : 1,
    scaleY: isSquashed ? 0.78 : 1,
  });
  for (const side of [-1, 1])
    for (const spread of [28, 36])
      drawCentredSprite({
        painter,
        name: "star",
        at: {
          x: x + side * (spread + burst * 10),
          y: feet - Math.sin(burst * 3) * 26,
        },
      });
  paintWord({ painter, word: "word-stomp", x, y: y - 158, originX: 0 });
};

export const paintTickPick = (pick: PaintTickPickParams) => {
  const { painter, move, back, pickedFor } = pick;
  const { layout, step } = painter;
  const top = { x: layout.hand[move].x, y: layout.hand[move].y - 36 };
  const home = layout.tick;

  if (pickedFor >= TICK_PICK.stompAt && pickedFor < TICK_PICK.returnAt)
    return paintStomp(pick);

  paintPlayedCard({
    painter,
    move,
    back,
    playedFor: pickedFor - TICK_PICK.returnAt,
  });

  if (pickedFor < TICK_PICK.leapAt)
    return paintTick({
      painter,
      pose: "angry",
      foot: step % 2,
      at: home,
      timeLeft: 0,
      scaleX: 1.12,
      scaleY: 0.78,
    });
  if (pickedFor >= TICK_PICK.homeAt)
    return paintTick({
      painter,
      pose: "hips",
      foot: step % 6 < 3 ? 1 : 0,
      at: home,
      timeLeft: 0,
    });

  const isLeaving = pickedFor < TICK_PICK.stompAt;
  const progress = isLeaving
    ? getProgress({
        time: pickedFor,
        from: TICK_PICK.leapAt,
        to: TICK_PICK.stompAt,
      })
    : getProgress({
        time: pickedFor,
        from: TICK_PICK.returnAt,
        to: TICK_PICK.homeAt,
      });
  const ground = mixPoints({
    from: isLeaving ? home : top,
    to: isLeaving ? top : home,
    progress,
  });
  paintTick({
    painter,
    pose: "jump",
    at: {
      x: ground.x,
      y: ground.y - Math.sin(progress * Math.PI) * (isLeaving ? 34 : 24),
    },
    timeLeft: 0,
    turn: isLeaving ? -progress * Math.PI * 2 : 0,
    ground: ground.y,
  });
};
