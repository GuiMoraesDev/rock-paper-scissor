import { NextResponse } from "next/server";
import { getGameById } from "@/lib/services/game.service";
import {
  authenticatePlayer,
  findTokenByGameAndPlayer,
} from "@/lib/services/playerToken.service";
import { sendToPlayer } from "@/lib/services/sse-connections.service";
import { captureApiError } from "@/lib/utils/capture-error";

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
    const game = getGameById({ id: gameId });
    if (!game || game.rematchRequestedBy === undefined) {
      return NextResponse.json(
        { error: "No rematch request pending" },
        { status: 409 },
      );
    }

    const requesterToken = findTokenByGameAndPlayer({
      gameId,
      playerIndex: game.rematchRequestedBy,
    });

    if (requesterToken) {
      sendToPlayer({
        gameId,
        token: requesterToken,
        event: "rematch-denied",
        data: {
          playerName: game.players[meta.playerIndex]?.name ?? "Opponent",
        },
      });
    }

    game.rematchRequestedBy = undefined;
    console.log(`Rematch denied in game ${gameId}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    captureApiError({ error, context: { gameId } });
    console.error("Error on rematch-denied:", error);
    return NextResponse.json(
      { error: "Failed to deny rematch" },
      { status: 500 },
    );
  }
};
