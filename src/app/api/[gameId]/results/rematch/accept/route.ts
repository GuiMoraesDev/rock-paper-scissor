import { NextResponse } from "next/server";
import { acceptRematch } from "@/lib/repositories/rematch.repository";
import { authenticatePlayer } from "@/lib/services/playerToken.service";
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

  try {
    acceptRematch({ gameId });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to create rematch game" });
  }
};
