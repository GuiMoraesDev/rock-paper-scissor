import { NextResponse } from "next/server";
import { deleteGame, getGameById } from "@/lib/services/game.service";
import {
  authenticatePlayer,
  deletePlayerToken,
  deleteTokensByGame,
} from "@/lib/services/playerToken.service";
import {
  broadcastToGame,
  removeConnection,
  removeGameConnections,
} from "@/lib/services/sse-connections.service";
import { captureApiError } from "@/lib/utils/capture-error";
import { sanitizeGame } from "../../../_lib/game.logic";

type RouteContext = { params: Promise<{ gameId: string }> };

export const POST = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = authenticatePlayer({
    request,
    gameId,
    allowedRoles: ["OWNER", "GUEST"],
  });
  if (!auth.success) return auth.response;

  const { meta, token } = auth;

  try {
    const game = getGameById({ id: gameId });
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    const playerName = game.players[meta.playerIndex]?.name ?? "Unknown player";
    const isCreator = meta.role === "OWNER";

    if (isCreator) {
      broadcastToGame({
        gameId,
        event: "player-disconnected",
        data: { playerName },
      });
      deleteTokensByGame(gameId);
      deleteGame(gameId);
      removeGameConnections(gameId);
      console.log(`${playerName} destroyed game ${gameId}`);
    } else {
      game.players.splice(meta.playerIndex, 1);
      game.status = "waiting";
      deletePlayerToken(token);
      removeConnection({ gameId, token });
      broadcastToGame({
        gameId,
        event: "game-updated",
        data: { game: sanitizeGame({ game }) },
      });
      console.log(`${playerName} left game ${gameId}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    captureApiError({ error, context: { gameId } });
    console.error("Error on leave-game:", error);
    return NextResponse.json(
      { error: "Failed to leave game" },
      { status: 500 },
    );
  }
};
