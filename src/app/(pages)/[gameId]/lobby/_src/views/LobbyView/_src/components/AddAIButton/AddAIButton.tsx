"use client";

import { useState } from "react";
import type { AIDifficulty } from "@/@types/game.types";
import { Button } from "@/components/atoms/Button";
import { getAIMoveHistory } from "@/lib/player-session";
import { useAddAIPlayerMutation } from "../../../../../hooks/useAddAIPlayerMutation";
import { AIDifficultyModal } from "./_src/components/AIDifficultyModal";

type AddAIButtonProps = {
  gameId: string;
};

export const AddAIButton = ({ gameId }: AddAIButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { mutate, isPending } = useAddAIPlayerMutation({
    onSuccess: () => setIsModalOpen(false),
  });

  const handleAddAI = (difficulty: AIDifficulty) => {
    const moveHistory = difficulty === "hard" ? getAIMoveHistory() : [];
    mutate({ gameId, difficulty, moveHistory });
  };

  return (
    <>
      <Button
        variant="main"
        data-testid="add-ai-button"
        disabled={isPending}
        onClick={() => setIsModalOpen(true)}
      >
        Play the AI
      </Button>

      <AIDifficultyModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSelect={handleAddAI}
      />
    </>
  );
};
