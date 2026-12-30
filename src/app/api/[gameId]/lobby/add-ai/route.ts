import { NextResponse } from "next/server";
import { addAISchema } from "@/schemas/addAI/schema";
import { addAIPlayer } from "@/server/repositories/lobby.repository";
import { authenticatePlayer } from "@/server/services/playerToken.service";
import { broadcastToGame } from "@/server/services/sse-connections.service";
import { handleApiError } from "@/server/utils/capture-error";

type RouteContext = { params: Promise<{ gameId: string }> };

export const POST = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = await authenticatePlayer({
    request,
    gameId,
    allowedRoles: ["OWNER"],
  });

  if (!auth.success) return auth.response;

  try {
    const body = await request.json();
    const { difficulty } = addAISchema.parse(body);

    const result = await addAIPlayer({ gameId, difficulty });

    await broadcastToGame({
      gameId,
      event: "game-updated",
      data: { game: result.game },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to add AI player" });
  }
};
