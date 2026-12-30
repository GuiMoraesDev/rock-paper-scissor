import { StatusScreen } from "../../../_src/components/StatusScreen";
import type { GameError } from "../providers/GameSSEProvider";

type Props = {
  error: NonNullable<GameError>;
};

export const GameErrorScreen = ({ error }: Props) => {
  const heading =
    error.type === "player-disconnected"
      ? `${error.playerName} disconnected.`
      : "Connection lost.";

  const subtext =
    error.type === "player-disconnected"
      ? "To continue playing, create a new game."
      : "To continue playing, start a new game.";

  return (
    <StatusScreen title={heading} message={subtext} line="Not my fault." />
  );
};
