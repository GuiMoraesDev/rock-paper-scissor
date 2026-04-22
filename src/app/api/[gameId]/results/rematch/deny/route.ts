import { NextResponse } from "next/server";
import { denyRematch } from "@/lib/repositories/rematch.repository";
import { authenticatePlayer } from "@/lib/services/playerToken.service";
import { sendToPlayer } from "@/lib/services/sse-connections.service";
import { handleApiError } from "@/lib/utils/capture-error";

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
    const result = denyRematch({ gameId, playerIndex: meta.playerIndex });

    if (result.requesterToken) {
      sendToPlayer({
        gameId,
        token: result.requesterToken,
        event: "rematch-denied",
        data: { playerName: result.denyingPlayerName },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to deny rematch" });
  }
};
