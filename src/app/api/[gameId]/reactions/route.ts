import { NextResponse } from "next/server";
import { SSEEvents } from "@/constants/sse-events.constants";
import { sendReactionSchema } from "@/schemas/sendReaction/schema";
import { claimReaction } from "@/server/repositories/reaction.repository";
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

  const { playerIndex } = auth.meta;

  try {
    const body = await request.json();
    const { reaction } = sendReactionSchema.parse(body);

    await claimReaction({ gameId, playerIndex });
    await broadcastToGame({
      gameId,
      event: SSEEvents.REACTION,
      data: { playerIndex, reaction },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to send reaction" });
  }
};
