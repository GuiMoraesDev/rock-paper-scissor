"use client";

import { Button } from "@/components/atoms/Button";
import { useStageLayout } from "@/components/atoms/Stage";
import { useKickPlayerMutation } from "../../../../../hooks/useKickPlayerMutation";

type KickPlayerButtonProps = {
  gameId: string;
  playerName: string;
};

export const KickPlayerButton = ({
  gameId,
  playerName,
}: KickPlayerButtonProps) => {
  const { mutate, isPending } = useKickPlayerMutation();

  const layout = useStageLayout();
  if (!layout) return null;

  const { x, y } = layout.rivalSeat;

  return (
    <Button
      size="icon"
      data-testid="kick-player-button"
      onClick={() => mutate({ gameId })}
      disabled={isPending}
      className="absolute -translate-y-1/2"
      style={{ left: `${(x + 36) / 8}rem`, top: `${y / 8}rem` }}
      aria-label={`Kick ${playerName}`}
    >
      X
    </Button>
  );
};
