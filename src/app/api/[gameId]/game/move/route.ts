import { NextResponse } from "next/server";
import { submitMove } from "@/lib/repositories/game.repository";
import { authenticatePlayer } from "@/lib/services/playerToken.service";
import { broadcastToGame } from "@/lib/services/sse-connections.service";
import { handleApiError } from "@/lib/utils/capture-error";
import { makeMoveSchema } from "@/schemas/makeMove/schema";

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
    const body = await request.json();
    const { move } = makeMoveSchema.parse(body);

    const result = submitMove({ gameId, playerIndex: meta.playerIndex, move });

    broadcastToGame({
      gameId,
      event: "game-updated",
      data: { game: result.game },
    });

    if (result.isRoundComplete && result.roundResult && result.fullGame) {
      broadcastToGame({
        gameId,
        event: "round-result",
        data: { game: result.fullGame, roundResult: result.roundResult },
      });
    }

    if (result.isFinished && result.fullGame) {
      broadcastToGame({
        gameId,
        event: "game-finished",
        data: { game: result.fullGame },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to process move" });
  }
};
