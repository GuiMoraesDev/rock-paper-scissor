import { NextResponse } from "next/server";
import { getGameById } from "@/lib/services/game.service";
import { authenticatePlayer } from "@/lib/services/playerToken.service";
import { broadcastToGame } from "@/lib/services/sse-connections.service";
import { captureApiError } from "@/lib/utils/capture-error";
import { sanitizeGame } from "../../../_lib/game.logic";

type RouteContext = { params: Promise<{ gameId: string }> };

export const POST = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = authenticatePlayer({ request, gameId, allowedRoles: ["OWNER"] });
  if (!auth.success) return auth.response;

  try {
    const { difficulty, moveHistory } = await request.json();

    if (!["easy", "normal", "hard"].includes(difficulty)) {
      return NextResponse.json(
        { error: "Invalid difficulty" },
        { status: 400 },
      );
    }

    const game = getGameById({ id: gameId });
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    if (game.players.length >= 2) {
      return NextResponse.json({ error: "Game is full" }, { status: 409 });
    }

    if (game.status !== "waiting") {
      return NextResponse.json(
        { error: "Game already started" },
        { status: 409 },
      );
    }

    game.players.push({
      id: "ai-bot",
      name: `AI (${difficulty})`,
      ready: true,
      move: null,
      score: 0,
    });
    game.aiDifficulty = difficulty;
    game.aiMoveHistory = Array.isArray(moveHistory) ? moveHistory : [];

    broadcastToGame({
      gameId,
      event: "game-updated",
      data: { game: sanitizeGame({ game }) },
    });

    console.log(`AI (${difficulty}) added to game ${gameId}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    captureApiError({ error, context: { gameId } });
    console.error("Error adding AI player:", error);
    return NextResponse.json(
      { error: "Failed to add AI player" },
      { status: 500 },
    );
  }
};
