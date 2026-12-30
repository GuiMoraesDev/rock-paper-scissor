"use client";

import type { ReactNode } from "react";
import { use } from "react";
import { ConnectionNotice } from "./_src/components/ConnectionNotice";
import { GameErrorScreen } from "./_src/components/GameErrorScreen";
import { GameLoadingScreen } from "./_src/components/GameLoadingScreen";
import { GameNotFound } from "./_src/components/GameNotFound";
import {
  GameNotFoundProvider,
  useGameNotFound,
} from "./_src/providers/GameNotFoundProvider";
import { GameSSEProvider, useGameSSE } from "./_src/providers/GameSSEProvider";

type GameLayoutInnerProps = {
  children: ReactNode;
};

const GameLayoutInner = ({ children }: GameLayoutInnerProps) => {
  const { gameNotFound } = useGameNotFound();
  const { game, playerIndex, error } = useGameSSE();

  if (gameNotFound) {
    return <GameNotFound />;
  }

  if (error) {
    return <GameErrorScreen error={error} />;
  }

  if (!game && playerIndex === -1) {
    return <GameLoadingScreen />;
  }

  return (
    <>
      <ConnectionNotice />
      {children}
    </>
  );
};

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ gameId: string }>;
};

export default function GameIdLayout({ children, params }: LayoutProps) {
  const { gameId } = use(params);

  return (
    <GameNotFoundProvider>
      <GameSSEProvider gameId={gameId}>
        <GameLayoutInner>{children}</GameLayoutInner>
      </GameSSEProvider>
    </GameNotFoundProvider>
  );
}
