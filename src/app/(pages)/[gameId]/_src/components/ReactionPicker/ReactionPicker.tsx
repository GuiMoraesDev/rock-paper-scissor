"use client";

import { type FocusEvent, type KeyboardEvent, useRef, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Window } from "@/components/atoms/Window";
import {
  REACTION_COOLDOWN_MS,
  REACTIONS,
  type Reaction,
} from "@/constants/reactions.constants";
import { isAIGame } from "@/utils/is-ai-game";
import { useSendReactionMutation } from "../../hooks/useSendReactionMutation";
import { useGameSSE } from "../../providers/GameSSEProvider";

const BUBBLE = "M3 2h10v1h1v7h-1v1H8v1H7v1H6v1H5v-3H3v-1H2V3h1z";

export const ReactionPicker = () => {
  const { game } = useGameSSE();
  const {
    mutate: sendReaction,
    reset,
    isPending,
    isSuccess,
  } = useSendReactionMutation();
  const [isOpen, setIsOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);

  if (!game || game.players.length < 2 || isAIGame({ game })) return null;

  const isCoolingDown = isPending || isSuccess;

  const closePicker = () => {
    setIsOpen(false);
    openerRef.current?.focus();
  };

  const chooseReaction = (reaction: Reaction["id"]) => {
    closePicker();
    sendReaction(
      { gameId: game.id, reaction },
      { onSuccess: () => setTimeout(reset, REACTION_COOLDOWN_MS) },
    );
  };

  const closeOnEscape = ({ key }: KeyboardEvent) => {
    if (key === "Escape" && isOpen) closePicker();
  };

  const closeOnLeave = ({ currentTarget, relatedTarget }: FocusEvent) => {
    if (!currentTarget.contains(relatedTarget)) setIsOpen(false);
  };

  return (
    <fieldset
      aria-label="Reactions"
      tabIndex={-1}
      className="absolute left-2 top-[4.75rem] z-20 wide:top-2"
      onKeyDown={closeOnEscape}
      onBlur={closeOnLeave}
    >
      <Button
        ref={openerRef}
        size="icon"
        aria-label="Send a reaction"
        aria-expanded={isOpen}
        aria-disabled={isCoolingDown}
        data-testid="reaction-button"
        onClick={() => !isCoolingDown && setIsOpen(!isOpen)}
      >
        <svg
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          fill="currentColor"
          aria-hidden="true"
          className="size-8"
        >
          <path d={BUBBLE} />
        </svg>
      </Button>
      {isOpen && (
        <Window className="absolute left-0 top-full mt-2 grid w-[21.75rem] grid-cols-2 gap-3">
          {REACTIONS.map(({ id, line }, index) => (
            <Button
              key={id}
              autoFocus={index === 0}
              data-testid={`reaction-${id}`}
              onClick={() => chooseReaction(id)}
            >
              {line}
            </Button>
          ))}
        </Window>
      )}
    </fieldset>
  );
};
