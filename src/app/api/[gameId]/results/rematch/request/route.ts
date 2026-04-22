import { NextResponse } from "next/server";
import { getGameById } from "@/lib/services/game.service";
import {
  authenticatePlayer,
  findTokenByGameAndPlayer,
} from "@/lib/services/playerToken.service";
import { sendToPlayer } from "@/lib/services/sse-connections.service";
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

  const { meta } = auth;

  try {
    const game = getGameById({ id: gameId });
    if (!game || game.status !== "finished") {
      return NextResponse.json(
        { error: "Game is not finished" },
        { status: 409 },
      );
    }

    // AI game: immediately create rematch
    if (game.aiDifficulty !== undefined) {
      createRematchGame({ oldGame: game, oldGameId: gameId });
      return NextResponse.json({ success: true });
    }

    // PvP game: notify opponent
    game.rematchRequestedBy = meta.playerIndex;
    const playerName = game.players[meta.playerIndex]?.name ?? "Unknown";

    const opponentIndex = meta.playerIndex === 0 ? 1 : 0;
    const opponentToken = findTokenByGameAndPlayer({
      gameId,
      playerIndex: opponentIndex,
    });

    if (opponentToken) {
      sendToPlayer({
        gameId,
        token: opponentToken,
        event: "rematch-requested",
        data: { playerName },
      });
    }

    console.log(`${playerName} requested rematch in game ${gameId}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    captureApiError({ error, context: { gameId } });
    console.error("Error on request-rematch:", error);
    return NextResponse.json(
      { error: "Failed to request rematch" },
      { status: 500 },
    );
  }
};
