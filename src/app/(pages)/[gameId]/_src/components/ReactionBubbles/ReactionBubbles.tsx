import { SpeechBubble, useStageLayout } from "@/components/atoms/Stage";
import type { StageLayout, StagePoint } from "@/lib/stage/arrange-stage";
import { useGameSSE } from "../../providers/GameSSEProvider";

const FIGHTER_HEIGHT = 60;

export type ReactionPlace = "lobby" | "table" | "fight";

type FindSpeakersParams = { layout: StageLayout; place: ReactionPlace };

type Speakers = { mine: StagePoint; rival: StagePoint };

const findSpeakers = ({ layout, place }: FindSpeakersParams): Speakers => {
  if (place === "lobby")
    return { mine: layout.mySeat, rival: layout.rivalSeat };
  if (place === "table") return { mine: layout.slot, rival: layout.rivalSeat };

  const { origin, mine, rival } = layout.fight;
  const [myHead, rivalHead] = [mine, rival].map(({ x, y }) => ({
    x: origin.x + x,
    y: origin.y + y - FIGHTER_HEIGHT,
  }));
  return { mine: myHead, rival: rivalHead };
};

type Props = { place: ReactionPlace };

export const ReactionBubbles = ({ place }: Props) => {
  const { game, playerIndex, reactions } = useGameSSE();
  const layout = useStageLayout();
  if (!layout) return null;

  const speakers = findSpeakers({ layout, place });
  const myLine = reactions[playerIndex]?.line;
  const rivalLine = reactions[1 - playerIndex]?.line;

  return (
    <>
      <p role="status" className="sr-only">
        {rivalLine && `${game?.players[1 - playerIndex]?.name}: ${rivalLine}`}
      </p>
      {myLine && <SpeechBubble at={speakers.mine}>{myLine}</SpeechBubble>}
      {rivalLine && (
        <SpeechBubble at={speakers.rival}>{rivalLine}</SpeechBubble>
      )}
    </>
  );
};
