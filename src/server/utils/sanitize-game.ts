import type { Game, GameState } from "@/@types/game.types";

type SanitizeGameParams = { game: Game; revealMoves?: boolean };

export const sanitizeGame = ({
  game,
  revealMoves = false,
}: SanitizeGameParams): GameState => ({
  id: game.id,
  rounds: game.rounds,
  currentRound: game.currentRound,
  status: game.status,
  roundResults: game.roundResults,
  winner: game.winner,
  players: game.players.map((player) => ({
    name: player.name,
    cardBack: player.cardBack,
    ready: player.ready,
    score: player.score,
    hasChosen: !!player.move,
    ...(revealMoves && { move: player.move ?? undefined }),
  })),
});
