import { useEffect, useRef } from "react";
import { Button } from "@/components/atoms/Button";
import { Modal } from "@/components/atoms/Modal";
import { useArtStyle } from "@/components/atoms/Stage";
import { ART_STYLES } from "@/constants/art-styles.constants";
import { MOVES_OPTIONS } from "@/constants/moves.constants";
import sprites from "@/constants/sprites.json";
import { saveArtStyle } from "@/lib/player-profile";

type Props = { open: boolean; onClose: () => void };

export const StylePicker = ({ open, onClose }: Props) => {
  const current = useArtStyle();
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (open)
      listRef.current
        ?.querySelector<HTMLElement>("[aria-pressed=true]")
        ?.focus();
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby="style-picker-title"
      className="grid w-[23.375rem] gap-3.5"
    >
      <h2 id="style-picker-title" className="text-center text-gold">
        Tick's secret stash
      </h2>
      <ul ref={listRef} className="grid gap-3">
        {ART_STYLES.map((artStyle) => (
          <li key={artStyle.id} className="grid">
            <Button
              aria-pressed={artStyle.id === current.id}
              data-testid={`style-${artStyle.id}`}
              data-sound="join"
              className="flex items-center justify-between py-1 aria-pressed:bg-teal aria-pressed:shadow-button-selected"
              onClick={() => saveArtStyle({ artStyle })}
            >
              {artStyle.name}
              <span className="flex">
                {MOVES_OPTIONS.map((move) => (
                  <svg
                    key={move}
                    aria-hidden="true"
                    viewBox={sprites[artStyle.id][move].join(" ")}
                    className="size-[4.5rem] [image-rendering:pixelated]"
                  >
                    <image href={`/art/${artStyle.id}/sprites.png`} />
                  </svg>
                ))}
              </span>
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="main" data-testid="close-picker" onClick={onClose}>
        Close
      </Button>
    </Modal>
  );
};
