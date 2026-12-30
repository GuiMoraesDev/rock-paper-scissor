import type { GameState } from "@/@types/game.types";

type IsAIGameParams = { game: GameState };

export const isAIGame = ({ game }: IsAIGameParams) =>
  game.players.some(({ name }) => name.startsWith("AI ("));
