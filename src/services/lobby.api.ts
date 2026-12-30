import type { AIDifficulty, GameState, Move } from "@/@types/game.types";
import type { CardBack } from "@/constants/card-backs.constants";
import { api } from "./api";

type CreateGamePayload = {
  playerName: string;
  rounds: number;
  cardBack: CardBack["id"];
  hasTimer: boolean;
};
type CreateGameResponse = {
  gameId: string;
  playerToken: string;
  game: GameState;
};

export const createGame = async ({
  playerName,
  rounds,
  cardBack,
  hasTimer,
}: CreateGamePayload): Promise<CreateGameResponse> => {
  const { data } = await api.post<CreateGameResponse>("/api/create", {
    playerName,
    rounds,
    cardBack,
    hasTimer,
  });
  return data;
};

type JoinGamePayload = {
  gameId: string;
  playerName: string;
  cardBack: CardBack["id"];
};
type JoinGameResponse = {
  gameId: string;
  playerToken: string;
  game: GameState;
};

export const joinGame = async ({
  gameId,
  playerName,
  cardBack,
}: JoinGamePayload): Promise<JoinGameResponse> => {
  const { data } = await api.post<JoinGameResponse>("/api/join", {
    gameId: gameId.trim().toUpperCase(),
    playerName: playerName.trim(),
    cardBack,
  });
  return data;
};

type GameIdPayload = { gameId: string };

export const markPlayerReady = async ({
  gameId,
}: GameIdPayload): Promise<void> => {
  await api.post(`/api/${gameId}/lobby/ready`);
};

type AddAIPayload = {
  gameId: string;
  difficulty: AIDifficulty;
  moveHistory: Move[];
};

export const addAIPlayer = async ({
  gameId,
  difficulty,
  moveHistory,
}: AddAIPayload): Promise<void> => {
  await api.post(`/api/${gameId}/lobby/add-ai`, { difficulty, moveHistory });
};

export const kickPlayer = async ({ gameId }: GameIdPayload): Promise<void> => {
  await api.post(`/api/${gameId}/lobby/kick`);
};

export const leaveGame = async ({ gameId }: GameIdPayload): Promise<void> => {
  await api.post(`/api/${gameId}/lobby/leave`);
};
