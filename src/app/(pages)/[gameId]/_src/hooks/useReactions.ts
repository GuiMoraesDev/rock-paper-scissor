import { useCallback, useRef, useState } from "react";
import { REACTIONS, type Reaction } from "@/constants/reactions.constants";

const REACTION_VISIBLE_MS = 2500;

export type PlayerReactions = Record<number, Reaction | undefined>;

type ShowReactionParams = { playerIndex: number; reaction: Reaction["id"] };

export const useReactions = () => {
  const [reactions, setReactions] = useState<PlayerReactions>({});
  const timers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  const showReaction = useCallback(
    ({ playerIndex, reaction }: ShowReactionParams) => {
      const shown = REACTIONS.find(({ id }) => id === reaction);

      clearTimeout(timers.current[playerIndex]);
      setReactions((current) => ({ ...current, [playerIndex]: shown }));
      timers.current[playerIndex] = setTimeout(
        () =>
          setReactions((current) => ({ ...current, [playerIndex]: undefined })),
        REACTION_VISIBLE_MS,
      );
    },
    [],
  );

  return { reactions, showReaction };
};
