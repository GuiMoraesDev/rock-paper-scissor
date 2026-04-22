import type { Move } from "@/@types/game.types";

type ResolveRoundParams = { player1Move: Move; player2Move: Move };

export const resolveRound = ({
  player1Move,
  player2Move,
}: ResolveRoundParams): "player1" | "player2" | "draw" => {
  if (player1Move === player2Move) return "draw";

  if (
    (player1Move === "rock" && player2Move === "scissors") ||
    (player1Move === "scissors" && player2Move === "paper") ||
    (player1Move === "paper" && player2Move === "rock")
  ) {
    return "player1";
  }

  return "player2";
};
