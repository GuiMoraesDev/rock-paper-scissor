import { NextResponse } from "next/server";
import { denyRematch } from "@/server/repositories/rematch.repository";
import { authenticatePlayer } from "@/server/services/playerToken.service";
import { sendToPlayer } from "@/server/services/sse-connections.service";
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

  const { meta } = auth;

  try {
    const result = await denyRematch({ gameId, playerIndex: meta.playerIndex });

    if (result.requesterToken) {
      await sendToPlayer({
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
