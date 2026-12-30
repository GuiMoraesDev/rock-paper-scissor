import type { Game } from "@/@types/game.types";
import { CARD_BACKS } from "@/constants/card-backs.constants";

type RedisHash = Record<string, string>;

type SerializedGame = {
  meta: RedisHash;
  players: string[];
  rounds: string[];
};

type SerializeGameParams = { game: Game };

export const serializeGame = ({
  game,
}: SerializeGameParams): SerializedGame => {
  const meta: RedisHash = {
    id: game.id,
    rounds: String(game.rounds),
    currentRound: String(game.currentRound),
    hasTimer: String(game.hasTimer),
    status: game.status,
  };

  if (game.winner !== undefined) meta.winner = game.winner;
  if (game.roundDeadline !== undefined) {
    meta.roundDeadline = String(game.roundDeadline);
  }
  if (game.rematchRequestedBy !== undefined) {
    meta.rematchRequestedBy = String(game.rematchRequestedBy);
  }
  if (game.aiDifficulty !== undefined) meta.aiDifficulty = game.aiDifficulty;
  if (game.aiMoveHistory !== undefined) {
    meta.aiMoveHistory = JSON.stringify(game.aiMoveHistory);
  }

  return {
    meta,
    players: game.players.map((player) => JSON.stringify(player)),
    rounds: game.roundResults.map((result) => JSON.stringify(result)),
  };
};

export const deserializeGame = ({
  meta,
  players,
  rounds,
}: SerializedGame): Game | null => {
  if (!meta.id) return null;

  const game: Game = {
    id: meta.id,
    version: Number(meta.version ?? 0),
    rounds: Number(meta.rounds),
    currentRound: Number(meta.currentRound),
    hasTimer: meta.hasTimer !== "false",
    status: meta.status as Game["status"],
    players: players.map((player) => ({
      cardBack: CARD_BACKS[0].id,
      ...JSON.parse(player),
    })),
    roundResults: rounds.map((result) => JSON.parse(result)),
  };

  if (meta.winner !== undefined) game.winner = meta.winner as Game["winner"];
  if (meta.roundDeadline !== undefined) {
    game.roundDeadline = Number(meta.roundDeadline);
  }
  if (meta.rematchRequestedBy !== undefined) {
    game.rematchRequestedBy = Number(meta.rematchRequestedBy);
  }
  if (meta.aiDifficulty !== undefined) {
    game.aiDifficulty = meta.aiDifficulty as Game["aiDifficulty"];
  }
  if (meta.aiMoveHistory !== undefined) {
    game.aiMoveHistory = JSON.parse(meta.aiMoveHistory);
  }

  return game;
};
