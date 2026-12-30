import type { CardBack } from "@/constants/card-backs.constants";
import type { CreateGameSchemaProps } from "@/schemas/createGame/schema";

export type Token = string;

export type RoundResult = {
  round: CreateGameSchemaProps["rounds"];
  moves: [Move, Move];
  winner: "player1" | "player2" | "draw";
  pickedByTick?: [boolean, boolean];
};

type ServerPlayer = {
  id: string;
  name: CreateGameSchemaProps["playerName"];
  cardBack: CardBack["id"];
  ready: boolean;
  move: Move | null;
  score: number;
};

export type Game = {
  id: string;
  version: number;
  rounds: CreateGameSchemaProps["rounds"];
  currentRound: CreateGameSchemaProps["rounds"];
  players: ServerPlayer[];
  roundResults: RoundResult[];
  hasTimer: CreateGameSchemaProps["hasTimer"];
  roundDeadline?: number;
  status: "waiting" | "ready" | "playing" | "round-result" | "finished";
  winner?: "player1" | "player2" | "draw";
  rematchRequestedBy?: number;
  aiDifficulty?: "easy" | "normal" | "hard";
  aiMoveHistory?: Move[];
};

export type PlayerMeta = {
  gameId: string;
  playerIndex: number;
  role: "OWNER" | "GUEST";
};

export type AIDifficulty = "easy" | "normal" | "hard";

export type Move = "rock" | "paper" | "scissors";

export type Player = {
  name: string;
  cardBack: CardBack["id"];
  ready: boolean;
  score: number;
  hasChosen: boolean;
  move?: Move;
};

export type GameState = {
  id: string;
  version: number;
  rounds: number;
  currentRound: number;
  status: "waiting" | "ready" | "playing" | "round-result" | "finished";
  players: Player[];
  roundResults: RoundResult[];
  winner?: "player1" | "player2" | "draw";
  roundTimeLeftMs?: number;
};
