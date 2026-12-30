"use client";

import type { AIDifficulty } from "@/@types/game.types";
import { Button } from "@/components/atoms/Button";
import { Modal } from "@/components/atoms/Modal";

const DIFFICULTY_OPTIONS: {
  value: AIDifficulty;
  label: string;
  description: string;
}[] = [
  { value: "easy", label: "Easy", description: "Random moves" },
  { value: "normal", label: "Normal", description: "Learns during the game" },
  { value: "hard", label: "Hard", description: "Remembers every game" },
];

type AIDifficultyModalProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (difficulty: AIDifficulty) => void;
};

export const AIDifficultyModal = ({
  open,
  onClose,
  onSelect,
}: AIDifficultyModalProps) => (
  <Modal
    open={open}
    onClose={onClose}
    aria-labelledby="ai-difficulty-title"
    className="grid w-[21.25rem] gap-4 text-center"
  >
    <h2 id="ai-difficulty-title" className="text-gold">
      How smart is it?
    </h2>

    <div className="grid gap-3">
      {DIFFICULTY_OPTIONS.map((option) => (
        <Button
          key={option.value}
          data-testid={`ai-difficulty-${option.value}`}
          onClick={() => onSelect(option.value)}
        >
          <span className="grid">
            <span>{option.label}</span>
            <span className="text-soft">{option.description}</span>
          </span>
        </Button>
      ))}
    </div>
  </Modal>
);
