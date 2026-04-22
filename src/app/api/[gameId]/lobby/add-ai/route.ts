import { NextResponse } from "next/server";
import { addAIPlayer } from "@/lib/repositories/lobby.repository";
import { authenticatePlayer } from "@/lib/services/playerToken.service";
import { broadcastToGame } from "@/lib/services/sse-connections.service";
import { handleApiError } from "@/lib/utils/capture-error";
import { addAISchema } from "@/schemas/addAI/schema";

type RouteContext = { params: Promise<{ gameId: string }> };

export const POST = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = authenticatePlayer({ request, gameId, allowedRoles: ["OWNER"] });

  if (!auth.success) return auth.response;

  try {
    const body = await request.json();
    const { difficulty } = addAISchema.parse(body);

    const result = addAIPlayer({ gameId, difficulty });

    broadcastToGame({
      gameId,
      event: "game-updated",
      data: { game: result.game },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to add AI player" });
  }
};
