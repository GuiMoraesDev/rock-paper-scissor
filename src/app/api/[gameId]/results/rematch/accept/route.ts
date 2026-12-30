import { NextResponse } from "next/server";
import { acceptRematch } from "@/server/repositories/rematch.repository";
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
    await acceptRematch({ gameId });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to create rematch game" });
  }
};
