import type { AIDifficulty, Move, RoundResult } from "@/@types/game.types";
import { MOVES_OPTIONS } from "@/constants/moves.constants";

const COUNTER_MOVE: Record<Move, Move> = {
  rock: "paper",
  paper: "scissors",
  scissors: "rock",
};

const RECENCY_DECAY = 0.85;

type Prediction = { move: Move; confidence: number };

type MoveHistoryParams = { moveHistory: Move[] };

const predictByRecency = ({
  moveHistory,
}: MoveHistoryParams): Prediction | null => {
  if (moveHistory.length === 0) return null;

  const weights: Record<string, number> = {};
  let totalWeight = 0;

  for (let i = 0; i < moveHistory.length; i++) {
    const weight = RECENCY_DECAY ** (moveHistory.length - 1 - i);
    weights[moveHistory[i]] = (weights[moveHistory[i]] || 0) + weight;
    totalWeight += weight;
  }

  let bestMove: Move | null = null;
  let bestWeight = 0;
  for (const [move, weight] of Object.entries(weights)) {
    if (weight > bestWeight) {
      bestWeight = weight;
      bestMove = move as Move;
    }
  }

  if (!bestMove) return null;
  return { move: bestMove, confidence: bestWeight / totalWeight };
};

const predictByTransition = ({
  moveHistory,
}: MoveHistoryParams): Prediction | null => {
  if (moveHistory.length < 3) return null;

  const transitions: Record<string, Record<string, number>> = {};
  for (let i = 0; i < moveHistory.length - 1; i++) {
    const prevMove = moveHistory[i];
    const nextMove = moveHistory[i + 1];
    if (!transitions[prevMove]) transitions[prevMove] = {};
    transitions[prevMove][nextMove] =
      (transitions[prevMove][nextMove] || 0) + 1;
  }

  const lastMove = moveHistory[moveHistory.length - 1];
  const nextMoveOptions = transitions[lastMove];
  if (!nextMoveOptions) return null;

  let totalTransitions = 0;
  let bestMove: Move | null = null;
  let bestCount = 0;
  for (const [move, count] of Object.entries(nextMoveOptions)) {
    totalTransitions += count;
    if (count > bestCount) {
      bestCount = count;
      bestMove = move as Move;
    }
  }

  if (!bestMove) return null;
  return { move: bestMove, confidence: bestCount / totalTransitions };
};

const predictBySequence = ({
  moveHistory,
}: MoveHistoryParams): Prediction | null => {
  if (moveHistory.length < 4) return null;

  for (
    let seqLen = 2;
    seqLen <= Math.min(4, Math.floor(moveHistory.length / 2));
    seqLen++
  ) {
    const recentSequence = moveHistory.slice(-seqLen);
    let matchCount = 0;
    let totalChecks = 0;

    for (let i = 0; i <= moveHistory.length - seqLen - 1; i++) {
      const candidate = moveHistory.slice(i, i + seqLen);
      if (candidate.every((move, index) => move === recentSequence[index])) {
        matchCount++;
      }
      totalChecks++;
    }

    if (matchCount >= 2) {
      for (let i = moveHistory.length - seqLen - 1; i >= 0; i--) {
        const candidate = moveHistory.slice(i, i + seqLen);
        if (
          candidate.every((move, index) => move === recentSequence[index]) &&
          i + seqLen < moveHistory.length
        ) {
          const nextMove = moveHistory[i + seqLen];
          const confidence = Math.min(matchCount / totalChecks + 0.2, 0.95);
          return { move: nextMove, confidence };
        }
      }
    }
  }

  return null;
};

type DetectCounterStrategyParams = { roundResults: RoundResult[] };

const detectCounterStrategy = ({
  roundResults,
}: DetectCounterStrategyParams): 1 | 2 => {
  const recentWindow = 5;
  const recentRounds = roundResults.slice(-recentWindow);
  if (recentRounds.length < 3) return 1;

  let playerWins = 0;
  for (const round of recentRounds) {
    if (round.winner === "player1") playerWins++;
  }

  return playerWins / recentRounds.length > 0.6 ? 2 : 1;
};

type PickBestPredictionParams = { predictions: (Prediction | null)[] };

const pickBestPrediction = ({
  predictions,
}: PickBestPredictionParams): Prediction | null => {
  let best: Prediction | null = null;
  for (const prediction of predictions) {
    if (prediction && (!best || prediction.confidence > best.confidence)) {
      best = prediction;
    }
  }
  return best;
};

const randomMove = (): Move =>
  MOVES_OPTIONS[Math.floor(Math.random() * MOVES_OPTIONS.length)];

type GenerateAIMoveParams = {
  difficulty: AIDifficulty;
  moveHistory: Move[];
  roundResults?: RoundResult[];
};

export const generateAIMove = ({
  difficulty,
  moveHistory,
  roundResults,
}: GenerateAIMoveParams): Move => {
  if (difficulty === "easy") {
    return randomMove();
  }

  if (difficulty === "normal") {
    const prediction = predictByRecency({ moveHistory });
    if (!prediction) return randomMove();
    return Math.random() < 0.6 ? COUNTER_MOVE[prediction.move] : randomMove();
  }

  // Hard mode: multi-strategy + meta-game awareness
  const predictions = [
    predictByRecency({ moveHistory }),
    predictByTransition({ moveHistory }),
    predictBySequence({ moveHistory }),
  ];

  const best = pickBestPrediction({ predictions });
  if (!best) return randomMove();

  if (Math.random() >= 0.85) return randomMove();

  const depth = detectCounterStrategy({ roundResults: roundResults ?? [] });

  return depth === 2 ? best.move : COUNTER_MOVE[best.move];
};
