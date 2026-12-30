import { StatusScreen } from "../../../_src/components/StatusScreen";

export const GameNotFound = () => (
  <StatusScreen
    data-testid="game-not-found"
    title="Game not found"
    message="This game doesn't exist or has already ended."
    line="Never heard of it."
  />
);
