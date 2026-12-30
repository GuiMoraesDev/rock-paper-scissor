"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Stage } from "@/components/atoms/Stage";
import { Window } from "@/components/atoms/Window";
import { playSound } from "@/lib/sound/play-sound";
import { getCardBackSprite } from "@/lib/stage/get-card-back-sprite";
import { paintCard } from "@/lib/stage/paint-card";
import { paintEmptySeat } from "@/lib/stage/paint-empty-seat";
import { paintTick } from "@/lib/stage/paint-tick";
import type { Painter } from "@/lib/stage/stage.types";
import { getProgress } from "@/lib/stage/tween/get-progress";
import { mixNumbers } from "@/lib/stage/tween/mix-numbers";
import { ReactionBubbles } from "../../../../_src/components/ReactionBubbles";
import { ReactionPicker } from "../../../../_src/components/ReactionPicker";
import { useGameSSE } from "../../../../_src/providers/GameSSEProvider";
import { useLeaveGameMutation } from "../../hooks/useLeaveGameMutation";
import { AddAIButton } from "./_src/components/AddAIButton";
import { CodeButton } from "./_src/components/CodeButton";
import { HostLine } from "./_src/components/HostLine";
import { KickPlayerButton } from "./_src/components/KickPlayerButton";
import { ReadyButton } from "./_src/components/ReadyButton";
import { SeatTag } from "./_src/components/SeatTag";

const DROP_LENGTH = 350;
const HOP_HEIGHT = 3;

type HopParams = { painter: Painter; isReady: boolean };

const measureHop = ({ painter: { step, isStill }, isReady }: HopParams) =>
  isReady && !isStill && step % 8 < 4 ? HOP_HEIGHT : 0;

type LobbyViewProps = {
  gameId: string;
};

export const LobbyView = ({ gameId }: LobbyViewProps) => {
  const { game, playerIndex } = useGameSSE();
  const { mutate: leaveGame, isPending: isLeaving } = useLeaveGameMutation();

  const me = game?.players[playerIndex];
  const rival = game?.players[1 - playerIndex];
  const players = game?.players ?? [];
  const myBack = me && getCardBackSprite({ players, playerIndex });
  const rivalBack =
    rival && getCardBackSprite({ players, playerIndex: 1 - playerIndex });
  const hasRival = Boolean(rival);
  const isMeReady = Boolean(me?.ready);
  const isRivalReady = Boolean(rival?.ready);
  const [seatedAt, setSeatedAt] = useState(0);
  const [wasSeated, setWasSeated] = useState(hasRival);

  if (hasRival !== wasSeated) {
    setWasSeated(hasRival);
    setSeatedAt(performance.now());
  }

  useEffect(() => {
    if (hasRival) playSound({ name: "join" });
  }, [hasRival]);

  const paint = useCallback(
    (painter: Painter) => {
      const { layout, now, step, isStill } = painter;
      const { mySeat, rivalSeat, host, isWide } = layout;

      if (rivalBack) {
        const fall = isStill
          ? 1
          : getProgress({ time: now - seatedAt, from: 0, to: DROP_LENGTH });
        paintCard({
          painter,
          name: rivalBack,
          at: {
            x: rivalSeat.x,
            y:
              mixNumbers({ from: -40, to: rivalSeat.y, progress: fall ** 2 }) -
              measureHop({ painter, isReady: isRivalReady }),
          },
        });
      } else paintEmptySeat({ painter, at: rivalSeat });

      if (myBack)
        paintCard({
          painter,
          name: myBack,
          at: {
            x: mySeat.x,
            y: mySeat.y - measureHop({ painter, isReady: isMeReady }),
          },
        });
      paintTick({
        painter,
        pose: "wave",
        foot: !isStill && step % 8 < 4 ? 1 : 0,
        at: host,
        gaze: { x: isWide ? 0.8 : -0.6, y: -0.6 },
      });
    },
    [myBack, rivalBack, isMeReady, isRivalReady, seatedAt],
  );

  if (!game || !me) return null;

  const isOwner = playerIndex === 0;
  const rounds = game.rounds === 1 ? "1 round" : `${game.rounds} rounds`;

  return (
    <Stage scene="night" paint={paint} data-testid="lobby-screen">
      <h1 className="sr-only">Lobby</h1>
      <SeatTag
        seat="rivalSeat"
        data-testid={rival ? `player-${1 - playerIndex}` : "waiting-opponent"}
        note={rival && (rival.ready ? ": ready!" : " is here")}
      >
        {rival?.name ?? "No rival yet..."}
      </SeatTag>
      <SeatTag
        seat="mySeat"
        data-testid={`player-${playerIndex}`}
        note={me.ready ? ": ready!" : undefined}
      >
        {me.name}
      </SeatTag>
      {rival && isOwner && (
        <KickPlayerButton gameId={gameId} playerName={rival.name} />
      )}
      {!rival && <CodeButton code={game.id} />}
      <HostLine>{rival ? `${rounds}. Go!` : `${rounds}.`}</HostLine>
      <p className="sr-only">{rounds}</p>

      <Window className="absolute inset-x-2 bottom-2 z-10 grid grid-cols-[1fr_1.6fr] gap-3 text-center wide:inset-x-auto wide:left-1/2 wide:w-[31.25rem] wide:-translate-x-1/2">
        <Button
          data-testid="leave-game-button"
          disabled={isLeaving}
          onClick={() => leaveGame({ gameId })}
        >
          Leave
        </Button>
        {rival ? (
          <ReadyButton gameId={gameId} isReady={me.ready} />
        ) : (
          <AddAIButton gameId={gameId} />
        )}
      </Window>
      <ReactionPicker />
      <ReactionBubbles place="lobby" />
    </Stage>
  );
};
