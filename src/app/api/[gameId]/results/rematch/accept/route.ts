import { NextResponse } from "next/server";
import { getGameById } from "@/lib/services/game.service";
import { authenticatePlayer } from "@/lib/services/playerToken.service";
import { captureApiError } from "@/lib/utils/capture-error";
import { createRematchGame } from "../../../../_lib/game.logic";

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
    const oldGame = getGameById({ id: gameId });
    if (!oldGame || oldGame.rematchRequestedBy === undefined) {
      return NextResponse.json(
        { error: "No rematch request pending" },
        { status: 409 },
      );
    }

    createRematchGame({ oldGame, oldGameId: gameId });

    return NextResponse.json({ success: true });
  } catch (error) {
    captureApiError({ error, context: { gameId } });
    console.error("Error on rematch-accepted:", error);
    return NextResponse.json(
      { error: "Failed to create rematch game" },
      { status: 500 },
    );
  }
};
