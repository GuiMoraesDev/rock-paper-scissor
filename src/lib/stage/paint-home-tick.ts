import type { StagePoint } from "./arrange-stage";
import { drawCentredSprite } from "./draw-centred-sprite";
import { drawSprite } from "./draw-sprite";
import { paintHit } from "./fight/paint-hit";
import { paintSparkles } from "./fight/paint-sparkles";
import { paintWord } from "./fight/paint-word";
import { paintCard } from "./paint-card";
import { paintTick } from "./paint-tick";
import type { Painter } from "./stage.types";
import { getProgress } from "./tween/get-progress";

export type TickMood = "calm" | "ringing" | "popping" | "gift";

const POP_AT = 700;
const DEBRIS = 12;
const GIFT_HEIGHT = 98;
const ANGRY_POKES = 5;

type PaintHomeTickParams = {
  painter: Painter;
  mood: TickMood;
  pokes: number;
  pokedFor: number;
  isCheering: boolean;
  hasCard: boolean;
};

type PaintAtTickParams = PaintHomeTickParams & { at: StagePoint };

const paintRinging = ({ painter, pokedFor, at }: PaintAtTickParams) => {
  const foot = painter.step % 2;
  const swell = 1 + pokedFor / 2600;

  paintTick({
    painter,
    pose: "angry",
    foot,
    at: { x: at.x + (foot ? 2 : -2), y: at.y },
    ground: at.y,
    scaleX: swell,
    scaleY: swell,
  });
};

const paintPop = ({ painter, pokedFor, at }: PaintAtTickParams) => {
  const spread = (pokedFor - POP_AT) / 800;

  paintHit({ painter, at: { x: at.x, y: at.y - 24 }, age: pokedFor - POP_AT });
  for (let piece = 0; piece < DEBRIS; piece++) {
    const angle = (piece * Math.PI * 2) / DEBRIS;
    drawCentredSprite({
      painter,
      name: piece % 3 ? "puff" : "star",
      at: {
        x: at.x + Math.cos(angle) * spread * 40,
        y: at.y - 24 + Math.sin(angle) * spread * 30,
      },
    });
  }
  if (spread < 0.85)
    paintWord({ painter, word: "word-pop", x: at.x, y: at.y - 92, originX: 0 });
};

const paintGift = ({ painter, at }: PaintAtTickParams) => {
  const { step, isStill } = painter;
  const card = { x: at.x, y: at.y - GIFT_HEIGHT };

  paintTick({ painter, pose: "jump", at });
  paintCard({
    painter,
    name: "card-secret",
    at: { x: card.x, y: card.y - (!isStill && step % 8 > 3 ? 1 : 0) },
    shadowWidth: 0,
  });
  paintSparkles({ painter, at: card, progress: (step % 12) / 12 });
};

const paintKeptCard = ({ painter, at }: PaintAtTickParams) => {
  const { context } = painter;

  context.save();
  context.translate(at.x + 23, at.y - 20);
  context.rotate(0.24);
  drawSprite({
    painter,
    name: "card-secret",
    x: -17,
    y: -24,
    width: 34,
    height: 49,
  });
  context.restore();
};

export const paintHomeTick = (params: PaintHomeTickParams) => {
  const { painter, mood, pokes, pokedFor, isCheering, hasCard } = params;
  const { step, isStill, layout } = painter;
  const at = layout.cast.tick;

  if (mood === "ringing") return paintRinging({ ...params, at });
  if (mood === "popping") return paintPop({ ...params, at });
  if (mood === "gift") return paintGift({ ...params, at });

  if (hasCard) paintKeptCard({ ...params, at });
  if (!pokes)
    return paintTick({
      painter,
      pose: isCheering ? "happy" : "calm",
      at,
      gaze: { x: Math.sin(step / 9), y: 0.2 },
    });
  if (pokes >= ANGRY_POKES) {
    const shake = isStill ? 0 : step % 2;
    return paintTick({
      painter,
      pose: "angry",
      foot: shake,
      at: { x: at.x + shake, y: at.y },
    });
  }
  const recovery = getProgress({ time: pokedFor, from: 0, to: 250 });
  paintTick({
    painter,
    pose: "cross",
    at,
    scaleY: isStill ? 1 : 0.8 + 0.2 * recovery,
  });
};
