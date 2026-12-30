import { NextResponse } from "next/server";
import { makeMoveSchema } from "@/schemas/makeMove/schema";
import { submitMove } from "@/server/repositories/game.repository";
import { authenticatePlayer } from "@/server/services/playerToken.service";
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
    const body = await request.json();
    const { move } = makeMoveSchema.parse(body);

    await submitMove({ gameId, playerIndex: meta.playerIndex, move });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to process move" });
  }
};
