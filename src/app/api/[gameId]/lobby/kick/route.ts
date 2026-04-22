import { NextResponse } from "next/server";
import { getGameById } from "@/lib/services/game.service";
import {
  authenticatePlayer,
  deletePlayerToken,
  findTokenByGameAndPlayer,
} from "@/lib/services/playerToken.service";
import {
  broadcastToGame,
  removeConnection,
  sendToPlayer,
} from "@/lib/services/sse-connections.service";
import { captureApiError } from "@/lib/utils/capture-error";
import { sanitizeGame } from "../../../_lib/game.logic";

type RouteContext = { params: Promise<{ gameId: string }> };

export const POST = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = authenticatePlayer({ request, gameId, allowedRoles: ["OWNER"] });
  if (!auth.success) return auth.response;

  try {
    const game = getGameById({ id: gameId });
    if (!game || game.players.length < 2) {
      return NextResponse.json({ error: "No player to kick" }, { status: 409 });
    }

    if (game.status !== "waiting") {
      return NextResponse.json(
        { error: "Cannot kick during active game" },
        { status: 409 },
      );
    }

    const kicked = game.players[1];
    const kickedToken = findTokenByGameAndPlayer({ gameId, playerIndex: 1 });

    game.players.splice(1, 1);

    if (kickedToken) {
      sendToPlayer({
        gameId,
        token: kickedToken,
        event: "player-kicked",
        data: { message: "You have been kicked from the game." },
      });
      removeConnection({ gameId, token: kickedToken });
      deletePlayerToken(kickedToken);
    }

    broadcastToGame({
      gameId,
      event: "game-updated",
      data: { game: sanitizeGame({ game }) },
    });

    console.log(`${kicked.name} was kicked from game ${gameId}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    captureApiError({ error, context: { gameId } });
    console.error("Error on kick-player:", error);
    return NextResponse.json(
      { error: "Failed to kick player" },
      { status: 500 },
    );
  }
};
