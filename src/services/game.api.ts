import type { Move } from "@/@types/game.types";
import type { SubmitTimeoutSchemaProps } from "@/schemas/submitTimeout/schema";
import { api } from "./api";

type MakeMovePayload = { gameId: string; move: Move };

export const makeMove = async ({
  gameId,
  move,
}: MakeMovePayload): Promise<void> => {
  return api.post(`/api/${gameId}/game/move`, { move });
};

type GameIdPayload = { gameId: string };

export const startNextRound = async ({
  gameId,
}: GameIdPayload): Promise<void> => {
  return api.post(`/api/${gameId}/game/next-round`);
};

type SubmitTimeoutPayload = GameIdPayload & SubmitTimeoutSchemaProps;

export const submitTimeout = async ({
  gameId,
  round,
}: SubmitTimeoutPayload): Promise<void> => {
  return api.post(`/api/${gameId}/game/timeout`, { round });
};
