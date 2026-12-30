import { NextResponse } from "next/server";
import { requestRematch } from "@/server/repositories/rematch.repository";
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
    const result = await requestRematch({
      gameId,
      playerIndex: meta.playerIndex,
    });

    if (!result.isAI && result.opponentToken) {
      await sendToPlayer({
        gameId,
        token: result.opponentToken,
        event: "rematch-requested",
        data: { playerName: result.playerName },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to request rematch" });
  }
};
