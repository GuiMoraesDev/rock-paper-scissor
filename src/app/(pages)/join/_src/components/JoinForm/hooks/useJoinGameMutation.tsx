"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { setPlayerToken } from "@/lib/player-session";
import { joinGame } from "@/services/lobby.api";

export const useJoinGameMutation = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: joinGame,
    onSuccess: ({ gameId, playerToken }) => {
      setPlayerToken(playerToken, gameId);
      router.push(`/${gameId}/lobby`);
    },
  });
};
