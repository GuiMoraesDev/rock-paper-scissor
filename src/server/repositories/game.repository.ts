import type { Game, GameState, Move, RoundResult } from "@/@types/game.types";
import { MOVES_OPTIONS } from "@/constants/moves.constants";
import { trackAction } from "@/lib/monitoring";
import type { SubmitTimeoutSchemaProps } from "@/schemas/submitTimeout/schema";
import { updateGame } from "@/server/services/game.service";
import { broadcastToGame } from "@/server/services/sse-connections.service";
import { ApiError } from "@/server/utils/errors";
import { generateAIMove } from "@/server/utils/generate-ai-move";
import { pickRandomMove } from "@/server/utils/pick-random-move";
import { resolveRound } from "@/server/utils/resolve-round";
import { sanitizeGame } from "@/server/utils/sanitize-game";
import { startRoundTimer } from "@/server/utils/start-round-timer";

type BuildAIMoveHistoryParams = { game: Game };

const buildAIMoveHistory = ({ game }: BuildAIMoveHistoryParams): Move[] => {
  const current = game.roundResults.map((r) => r.moves[0]);
  const past = game.aiMoveHistory ?? [];
  return game.aiDifficulty === "normal" ? current : [...past, ...current];
};

type SubmitMoveParams = { gameId: string; playerIndex: number; move: Move };

type SubmitMoveResult = {
  game: GameState;
  isRoundComplete: boolean;
  roundResult?: RoundResult;
  isFinished: boolean;
  fullGame?: GameState;
};

type CompleteRoundParams = {
  game: Game;
  pickedByTick?: RoundResult["pickedByTick"];
};

const completeRound = ({
  game,
  pickedByTick,
}: CompleteRoundParams): SubmitMoveResult => {
  const player1Move = game.players[0].move;
  const player2Move = game.players[1].move;

  if (!player1Move || !player2Move) {
    return {
      game: sanitizeGame({ game }),
      isRoundComplete: false,
      isFinished: false,
    };
  }

  const winner = resolveRound({ player1Move, player2Move });

  const roundResult: RoundResult = {
    round: game.currentRound,
    moves: [player1Move, player2Move],
    winner,
    ...(pickedByTick && { pickedByTick }),
  };

  if (winner === "player1") game.players[0].score++;
  if (winner === "player2") game.players[1].score++;

  game.roundResults.push(roundResult);
  game.status = "round-result";

  const isFinished = game.currentRound >= game.rounds;

  if (isFinished) {
    const p1Score = game.players[0].score;
    const p2Score = game.players[1].score;
    game.winner =
      p1Score > p2Score ? "player1" : p2Score > p1Score ? "player2" : "draw";
    game.status = "finished";
  }

  return {
    game: sanitizeGame({ game }),
    isRoundComplete: true,
    roundResult,
    isFinished,
    fullGame: sanitizeGame({ game, revealMoves: true }),
  };
};

type ApplyMoveParams = Omit<SubmitMoveParams, "gameId"> & { game: Game };

const applyMove = ({
  game,
  playerIndex,
  move,
}: ApplyMoveParams): SubmitMoveResult => {
  if (game.status !== "playing")
    throw new ApiError("Game is not in playing state", 409);

  game.players[playerIndex].move = move;

  return completeRound({ game });
};

type PublishMoveResultParams = { gameId: string; result: SubmitMoveResult };

const publishMoveResult = async ({
  gameId,
  result,
}: PublishMoveResultParams): Promise<void> => {
  const { game, fullGame, roundResult, isFinished } = result;

  await broadcastToGame({ gameId, event: "game-updated", data: { game } });
  if (!fullGame || !roundResult) return;

  await broadcastToGame({
    gameId,
    event: "round-result",
    data: { game: fullGame, roundResult },
  });
  if (!isFinished) return;

  await broadcastToGame({
    gameId,
    event: "game-finished",
    data: { game: fullGame },
  });
  if (game.winner) {
    trackAction({
      action: "game_finished",
      attributes: { gameId, winner: game.winner },
    });
  }
};

export const submitMove = async ({
  gameId,
  playerIndex,
  move,
}: SubmitMoveParams): Promise<SubmitMoveResult> => {
  if (!MOVES_OPTIONS.includes(move)) throw new ApiError("Invalid move", 400);

  const result = await updateGame({
    gameId,
    mutate: (game) => applyMove({ game, playerIndex, move }),
  });
  if (!result) throw new ApiError("Game not found", 404);

  trackAction({
    action: "move_submitted",
    attributes: { gameId, move, playerIndex },
  });
  await publishMoveResult({ gameId, result });

  return result;
};

type ApplyTimeoutParams = SubmitTimeoutSchemaProps & { game: Game };

const applyTimeout = ({
  game,
  round,
}: ApplyTimeoutParams): SubmitMoveResult | null => {
  if (game.currentRound !== round)
    throw new ApiError("That round is not being played", 409);
  if (game.status !== "playing") return null;
  if (game.roundDeadline === undefined)
    throw new ApiError("This round has no timer", 409);
  if (Date.now() < game.roundDeadline)
    throw new ApiError("The round still has time left", 425);

  const [player1, player2] = game.players;
  const pickedByTick: RoundResult["pickedByTick"] = [
    !player1.move,
    !player2.move,
  ];
  player1.move ??= pickRandomMove();
  player2.move ??= pickRandomMove();

  return completeRound({ game, pickedByTick });
};

type SubmitTimeoutParams = SubmitTimeoutSchemaProps & { gameId: string };

export const submitTimeout = async ({
  gameId,
  round,
}: SubmitTimeoutParams): Promise<void> => {
  const result = await updateGame({
    gameId,
    mutate: (game) => applyTimeout({ game, round }),
  });
  if (result === undefined) throw new ApiError("Game not found", 404);
  if (!result) return;

  trackAction({ action: "round_timed_out", attributes: { gameId, round } });
  await publishMoveResult({ gameId, result });
};

type AdvanceToNextRoundParams = { gameId: string };

type AdvanceToNextRoundResult = { game: GameState };

type ApplyNextRoundParams = { game: Game };

const applyNextRound = ({ game }: ApplyNextRoundParams): Game => {
  if (game.status !== "round-result")
    throw new ApiError("Game is not in round-result state", 409);

  game.currentRound++;
  game.status = "playing";
  startRoundTimer({ game });
  for (const player of game.players) {
    player.move = null;
  }

  if (game.aiDifficulty) {
    const history = buildAIMoveHistory({ game });
    game.players[1].move = generateAIMove({
      difficulty: game.aiDifficulty,
      moveHistory: history,
      roundResults: game.roundResults,
    });
  }

  return game;
};

export const advanceToNextRound = async ({
  gameId,
}: AdvanceToNextRoundParams): Promise<AdvanceToNextRoundResult> => {
  const game = await updateGame({
    gameId,
    mutate: (draft) => applyNextRound({ game: draft }),
  });
  if (!game) throw new ApiError("Game not found", 404);

  trackAction({ action: "round_advanced", attributes: { gameId } });

  return { game: sanitizeGame({ game }) };
};
