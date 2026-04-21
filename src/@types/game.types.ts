import type { CreateGameSchemaProps } from "@/schemas/createGame/schema";

type RoundResult = {
  round: CreateGameSchemaProps["rounds"];
  moves: [string, string];
  winner: "player1" | "player2" | "draw";
};

type ServerPlayer = {
  id: string;
  name: CreateGameSchemaProps["playerName"];
  ready: boolean;
  move: string | null;
  score: number;
};

export type Game = {
  id: string;
  rounds: CreateGameSchemaProps["rounds"];
  currentRound: CreateGameSchemaProps["rounds"];
  players: ServerPlayer[];
  roundResults: RoundResult[];
  status: "waiting" | "ready" | "playing" | "round-result" | "finished";
  winner?: "player1" | "player2" | "draw";
  rematchRequestedBy?: number;
  aiDifficulty?: "easy" | "normal" | "hard";
  aiMoveHistory?: string[];
};
