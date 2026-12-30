import { NextResponse } from "next/server";
import { leaveGame } from "@/server/repositories/lobby.repository";
import { authenticatePlayer } from "@/server/services/playerToken.service";
import { broadcastToGame } from "@/server/services/sse-connections.service";
import { handleApiError } from "@/server/utils/capture-error";

type RouteContext = { params: Promise<{ gameId: string }> };

export const POST = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = await authenticatePlayer({
    request,
    gameId,
    allowedRoles: ["OWNER", "GUEST"],
  });
  if (!auth.success) return auth.response;

  const { meta, token } = auth;

  try {
    const result = await leaveGame({
      gameId,
      playerIndex: meta.playerIndex,
      token,
      role: meta.role,
    });

    if (!result.destroyed) {
      await broadcastToGame({
        gameId,
        event: "game-updated",
        data: { game: result.game },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to leave game" });
  }
};
