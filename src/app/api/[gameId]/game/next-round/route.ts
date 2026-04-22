import { NextResponse } from "next/server";
import { getGameById } from "@/lib/services/game.service";
import { authenticatePlayer } from "@/lib/services/playerToken.service";
import { broadcastToGame } from "@/lib/services/sse-connections.service";
import { captureApiError } from "@/lib/utils/capture-error";
import { generateAIMove } from "../../../_lib/ai-strategy";
import { getAIMoveHistory, sanitizeGame } from "../../../_lib/game.logic";

type RouteContext = { params: Promise<{ gameId: string }> };

export const POST = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = authenticatePlayer({
    request,
    gameId,
    allowedRoles: ["OWNER", "GUEST"],
  });
  if (!auth.success) return auth.response;

  try {
    const game = getGameById({ id: gameId });
    if (!game || game.status !== "round-result") {
      return NextResponse.json(
        { error: "Game is not in round-result state" },
        { status: 409 },
      );
    }

    game.currentRound++;
    game.status = "playing";
    game.players.forEach((p) => {
      p.move = null;
    });

    if (game.aiDifficulty) {
      const history = getAIMoveHistory({ game });
      game.players[1].move = generateAIMove({
        difficulty: game.aiDifficulty,
        moveHistory: history,
        roundResults: game.roundResults,
      });
    }

    broadcastToGame({
      gameId,
      event: "game-updated",
      data: { game: sanitizeGame({ game }) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    captureApiError({ error, context: { gameId } });
    console.error("Error on next-round:", error);
    return NextResponse.json(
      { error: "Failed to start next round" },
      { status: 500 },
    );
  }
};
