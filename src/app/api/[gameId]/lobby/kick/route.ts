import { NextResponse } from "next/server";
import { kickPlayer } from "@/lib/repositories/lobby.repository";
import { authenticatePlayer } from "@/lib/services/playerToken.service";
import { broadcastToGame } from "@/lib/services/sse-connections.service";
import { handleApiError } from "@/lib/utils/capture-error";

type RouteContext = { params: Promise<{ gameId: string }> };

export const POST = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = authenticatePlayer({ request, gameId, allowedRoles: ["OWNER"] });
  if (!auth.success) return auth.response;

  try {
    const result = kickPlayer({ gameId });

    broadcastToGame({
      gameId,
      event: "game-updated",
      data: { game: result.game },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to kick player" });
  }
};
