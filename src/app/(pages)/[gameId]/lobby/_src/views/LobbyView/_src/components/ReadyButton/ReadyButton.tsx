"use client";

import { Button } from "@/components/atoms/Button";
import { useMarkPlayerReadyMutation } from "../../../../../hooks/useMarkPlayerReadyMutation";

type ReadyButtonProps = {
  gameId: string;
  isReady: boolean;
};

export const ReadyButton = ({ gameId, isReady }: ReadyButtonProps) => {
  const { mutate, isPending } = useMarkPlayerReadyMutation();

  return (
    <Button
      variant="main"
      data-testid="ready-button"
      onClick={() => mutate({ gameId })}
      disabled={isReady || isPending}
    >
      {isReady ? "Ready!" : "I'm ready"}
    </Button>
  );
};
