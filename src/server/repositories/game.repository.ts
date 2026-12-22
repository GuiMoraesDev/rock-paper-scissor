import type { Game, GameState, Move, RoundResult } from "@/@types/game.types";
import { MOVES_OPTIONS } from "@/constants/moves.constants";
import { trackAction } from "@/lib/monitoring";
import { getGameById } from "@/server/services/game.service";
import { ApiError } from "@/server/utils/errors";
import { generateAIMove } from "@/server/utils/generate-ai-move";
import { resolveRound } from "@/server/utils/resolve-round";
import { sanitizeGame } from "@/server/utils/sanitize-game";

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

export const submitMove = ({
  gameId,
  playerIndex,
  move,
}: SubmitMoveParams): SubmitMoveResult => {
  if (!MOVES_OPTIONS.includes(move)) throw new ApiError("Invalid move", 400);

  const game = getGameById({ id: gameId });
  if (!game) throw new ApiError("Game not found", 404);
  if (game.status !== "playing")
    throw new ApiError("Game is not in playing state", 409);

  game.players[playerIndex].move = move;
  trackAction({
    action: "move_submitted",
    attributes: { gameId, move, playerIndex },
  });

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
    trackAction({
      action: "game_finished",
      attributes: { gameId, winner: game.winner },
    });
  }

  return {
    game: sanitizeGame({ game }),
    isRoundComplete: true,
    roundResult,
    isFinished,
    fullGame: sanitizeGame({ game, revealMoves: true }),
  };
};

type AdvanceToNextRoundParams = { gameId: string };

type AdvanceToNextRoundResult = { game: GameState };

export const advanceToNextRound = ({
  gameId,
}: AdvanceToNextRoundParams): AdvanceToNextRoundResult => {
  const game = getGameById({ id: gameId });
  if (!game) throw new ApiError("Game not found", 404);
  if (game.status !== "round-result")
    throw new ApiError("Game is not in round-result state", 409);

  game.currentRound++;
  game.status = "playing";
  for (const player of game.players) {
    player.move = null;
  }
  trackAction({ action: "round_advanced", attributes: { gameId } });

  if (game.aiDifficulty) {
    const history = buildAIMoveHistory({ game });
    game.players[1].move = generateAIMove({
      difficulty: game.aiDifficulty,
      moveHistory: history,
      roundResults: game.roundResults,
    });
  }

  return { game: sanitizeGame({ game }) };
};
