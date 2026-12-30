"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import {
  HotSpot,
  SpeechBubble,
  Stage,
  useStageLayout,
} from "@/components/atoms/Stage";
import {
  COMPLAINTS,
  NOTE_FOR_HUMANS,
  NOTE_FOR_MACHINES,
  TICK_LINES,
} from "@/constants/tick-notes.constants";
import {
  getSavedCardFound,
  saveCardFound,
  subscribeToProfile,
} from "@/lib/player-profile";
import { paintActor } from "@/lib/stage/paint-actor";
import { paintHomeTick, type TickMood } from "@/lib/stage/paint-home-tick";
import type { Painter } from "@/lib/stage/stage.types";
import { StylePicker } from "./StylePicker";
import { usePokes } from "./usePokes";

const CHEER_STEPS = 14;
const FIGHTERS = ["paper", "rock", "scissors"] as const;
const CHEER_ORDER = ["rock", "paper", "scissors", "tick"] as const;
const BUBBLE_HEIGHTS: Record<TickMood, number> = {
  calm: 60,
  ringing: 72,
  popping: 0,
  gift: 140,
};

type DescribeTickParams = { mood: TickMood; pokes: number; hasCard: boolean };

const describeTick = ({ mood, pokes, hasCard }: DescribeTickParams) => {
  if (mood === "ringing") return TICK_LINES.ringing;
  if (mood === "gift") return TICK_LINES.gift;
  if (mood === "popping" || !pokes) return "";

  return hasCard ? TICK_LINES.retired : COMPLAINTS[pokes];
};

type HomeLineProps = { mood: TickMood; children: string };

const HomeLine = ({ mood, children }: HomeLineProps) => {
  const layout = useStageLayout();
  if (!layout || !children) return null;

  const { x, y } = layout.cast.tick;
  return (
    <SpeechBubble at={{ x, y: y - BUBBLE_HEIGHTS[mood] }}>
      {children}
    </SpeechBubble>
  );
};

type Props = { children: ReactNode };

export const HomeStage = ({ children }: Props) => {
  const hasCard = useSyncExternalStore(
    subscribeToProfile,
    getSavedCardFound,
    () => false,
  );
  const { pokes, pokedAt, mood, pokeTick, calmTick } = usePokes({ hasCard });
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const isGift = mood === "gift";
  const line = describeTick({ mood, pokes, hasCard });

  useEffect(() => {
    console.log(NOTE_FOR_HUMANS);
    console.log(NOTE_FOR_MACHINES);
  }, []);

  const paint = useCallback(
    (painter: Painter) => {
      const { layout, step, now } = painter;
      const cheering =
        CHEER_ORDER[Math.floor(step / CHEER_STEPS) % CHEER_ORDER.length];

      FIGHTERS.forEach((name, index) => {
        paintActor({
          painter,
          name: cheering === name ? `${name}-win` : name,
          at: layout.cast[name],
          delay: index * 2,
          isFlipped: name === "scissors",
        });
      });
      paintHomeTick({
        painter,
        mood,
        pokes,
        pokedFor: now - pokedAt,
        isCheering: cheering === "tick",
        hasCard,
      });
    },
    [mood, pokes, pokedAt, hasCard],
  );

  const openPicker = () => {
    saveCardFound();
    calmTick();
    setIsPickerOpen(true);
  };

  return (
    <Stage scene="home" paint={paint}>
      {children}
      <HotSpot
        findSpot={({ cast }) => cast.tick}
        aria-label="Tick"
        data-testid="home-tick"
        data-sound="poke"
        className="h-[6.5rem] w-20"
        onClick={pokeTick}
      />
      {(isGift || hasCard) && (
        <HotSpot
          findSpot={({ cast: { tick } }) =>
            isGift
              ? { x: tick.x, y: tick.y - 58 }
              : { x: tick.x + 31, y: tick.y + 4 }
          }
          aria-label="Secret card"
          data-testid="secret-card"
          data-sound="flip"
          className={isGift ? "h-40 w-28" : "h-24 w-12"}
          onClick={openPicker}
        />
      )}
      <p role="status" className="sr-only">
        {isGift ? TICK_LINES.news : line && `Tick: ${line}`}
      </p>
      <HomeLine mood={mood}>{line}</HomeLine>
      <StylePicker open={isPickerOpen} onClose={() => setIsPickerOpen(false)} />
    </Stage>
  );
};
