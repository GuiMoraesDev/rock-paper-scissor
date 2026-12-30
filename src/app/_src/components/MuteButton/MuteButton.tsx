"use client";

import clsx from "clsx";
import { useEffect, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { getSavedMuted, saveMuted } from "@/lib/player-profile";
import { setSoundMuted } from "@/lib/sound/play-sound";
import { useClickSounds } from "./useClickSounds";

const SPEAKER = "M1 6h3v4H1zM4 5h1v6H4zM5 4h1v8H5zM6 3h1v10H6zM7 2h1v12H7z";
const WAVES = "M10 6h1v4h-1zM12 4h1v8h-1zM14 2h1v12h-1z";
const CROSS =
  "M10 5h1v1h-1zM11 6h1v1h-1zM12 7h1v2h-1zM11 9h1v1h-1zM10 10h1v1h-1zM13 6h1v1h-1zM14 5h1v1h-1zM13 9h1v1h-1zM14 10h1v1h-1z";

export const MuteButton = () => {
  const [muted, setMuted] = useState(false);
  useClickSounds();

  useEffect(() => setMuted(getSavedMuted()), []);
  useEffect(() => setSoundMuted({ muted }), [muted]);

  const toggleMuted = () => {
    setSoundMuted({ muted: !muted });
    setMuted(!muted);
    saveMuted({ muted: !muted });
  };

  return (
    <Button
      size="icon"
      aria-label="Sound"
      aria-pressed={!muted}
      data-testid="mute-button"
      className={clsx(
        "fixed right-2 top-[4.75rem] z-20",
        "[body:has([data-mute-place=bottom])_&]:absolute [body:has([data-mute-place=bottom])_&]:top-[calc(max(100svh,42rem)-3.25rem)]",
        "[body:has([data-mute-place=above-menu])_&]:absolute [body:has([data-mute-place=above-menu])_&]:top-[calc(max(100svh,42rem)-13.5rem)]",
        "wide:!fixed wide:!top-2",
      )}
      onClick={toggleMuted}
    >
      <svg
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        fill="currentColor"
        aria-hidden="true"
        className="size-8"
      >
        <path d={SPEAKER} />
        <path
          d={muted ? CROSS : WAVES}
          className={muted ? "text-peach" : undefined}
        />
      </svg>
    </Button>
  );
};
