import { Window } from "@/components/atoms/Window";
import { useGameSSE } from "../providers/GameSSEProvider";

export const ConnectionNotice = () => {
  const { isReconnecting, reconnectingPlayerName } = useGameSSE();

  if (!isReconnecting && !reconnectingPlayerName) return null;

  return (
    <Window
      role="status"
      data-testid="connection-notice"
      className="fixed left-1/2 top-4 z-40 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 text-center"
    >
      {isReconnecting
        ? "Reconnecting..."
        : `Waiting for ${reconnectingPlayerName}...`}
    </Window>
  );
};
