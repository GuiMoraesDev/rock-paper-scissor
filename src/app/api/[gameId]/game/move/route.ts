import { NextResponse } from "next/server";
import type { Game } from "@/@types/game.types";
import { getGameById } from "@/lib/services/game.service";
import { authenticatePlayer } from "@/lib/services/playerToken.service";
import { broadcastToGame } from "@/lib/services/sse-connections.service";
import { captureApiError } from "@/lib/utils/capture-error";
import {
  resolveRound,
  sanitizeGame,
  sanitizeGameFull,
  VALID_MOVES,
} from "../../../_lib/game.logic";

type RouteContext = { params: Promise<{ gameId: string }> };

export const POST = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = authenticatePlayer({
    request,
    gameId,
    allowedRoles: ["OWNER", "GUEST"],
  });
  if (!auth.success) return auth.response;

  const { meta } = auth;

  try {
    const { move } = await request.json();

    if (!VALID_MOVES.includes(move)) {
      return NextResponse.json({ error: "Invalid move" }, { status: 400 });
    }

    const game = getGameById({ id: gameId });
    if (!game || game.status !== "playing") {
      return NextResponse.json(
        { error: "Game is not in playing state" },
        { status: 409 },
      );
    }

    game.players[meta.playerIndex].move = move;

    broadcastToGame({
      gameId,
      event: "game-updated",
      data: { game: sanitizeGame({ game }) },
    });

    if (game.players[0].move && game.players[1].move) {
      const result = resolveRound({
        move1: game.players[0].move,
        move2: game.players[1].move,
      });

      const roundResult: Game["roundResults"][number] = {
        round: game.currentRound,
        moves: [game.players[0].move, game.players[1].move],
        winner: result,
      };

      if (result === "player1") game.players[0].score++;
      if (result === "player2") game.players[1].score++;

      game.roundResults.push(roundResult);
      game.status = "round-result";

      broadcastToGame({
        gameId,
        event: "round-result",
        data: { game: sanitizeGameFull({ game }), roundResult },
      });

      if (game.currentRound >= game.rounds) {
        game.status = "finished";

        const p1Score = game.players[0].score;
        const p2Score = game.players[1].score;
        game.winner =
          p1Score > p2Score
            ? "player1"
            : p2Score > p1Score
              ? "player2"
              : "draw";

        broadcastToGame({
          gameId,
          event: "game-finished",
          data: { game: sanitizeGameFull({ game }) },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    captureApiError({ error, context: { gameId } });
    console.error("Error on make-move:", error);
    return NextResponse.json(
      { error: "Failed to process move" },
      { status: 500 },
    );
  }
};
