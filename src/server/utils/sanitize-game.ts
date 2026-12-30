import type { Game, GameState } from "@/@types/game.types";

type MeasureTimeLeftParams = { game: Game };

const measureTimeLeft = ({
  game,
}: MeasureTimeLeftParams): number | undefined =>
  game.status === "playing" && game.roundDeadline !== undefined
    ? Math.max(0, game.roundDeadline - Date.now())
    : undefined;

type SanitizeGameParams = { game: Game; revealMoves?: boolean };

export const sanitizeGame = ({
  game,
  revealMoves = false,
}: SanitizeGameParams): GameState => ({
  id: game.id,
  version: game.version,
  rounds: game.rounds,
  currentRound: game.currentRound,
  status: game.status,
  roundResults: game.roundResults,
  winner: game.winner,
  roundTimeLeftMs: measureTimeLeft({ game }),
  players: game.players.map((player) => ({
    name: player.name,
    cardBack: player.cardBack,
    ready: player.ready,
    score: player.score,
    hasChosen: !!player.move,
    ...(revealMoves && { move: player.move ?? undefined }),
  })),
});
