import { NextResponse } from "next/server";
import { submitTimeoutSchema } from "@/schemas/submitTimeout/schema";
import { submitTimeout } from "@/server/repositories/game.repository";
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

  try {
    const body = await request.json();
    const { round } = submitTimeoutSchema.parse(body);

    await submitTimeout({ gameId, round });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to time out the round" });
  }
};
