import { captureError } from "@/lib/monitoring";
import { getGameById, markGameAbandoned } from "@/server/services/game.service";
import {
  authenticateSSE,
  getPlayerMeta,
} from "@/server/services/playerToken.service";
import {
  addConnection,
  broadcastToGame,
  getGameConnectionCount,
  removeConnection,
} from "@/server/services/sse-connections.service";
import {
  clearDisconnectTimer,
  setDisconnectTimer,
} from "@/server/services/timers.service";
import { sanitizeGame } from "@/server/utils/sanitize-game";

export const dynamic = "force-dynamic";

const HEARTBEAT_INTERVAL_MS = 15_000;
const DISCONNECT_TIMEOUT_MS = 30_000;

type RouteContext = { params: Promise<{ gameId: string }> };

export const GET = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = await authenticateSSE({ request, gameId });
  if (!auth.success) return auth.response;

  const { meta, token } = auth;

  clearDisconnectTimer(token);

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      addConnection({ gameId, token, controller });

      const game = await getGameById({ id: gameId });
      if (game) {
        const sanitized = sanitizeGame({
          game,
          revealMoves:
            game.status === "round-result" || game.status === "finished",
        });

        const message = `event: game-state\ndata: ${JSON.stringify({
          game: sanitized,
          playerIndex: meta.playerIndex,
        })}\n\n`;

        controller.enqueue(encoder.encode(message));
      }

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          clearInterval(heartbeat);
        }
      }, HEARTBEAT_INTERVAL_MS);

      request.signal.addEventListener("abort", async () => {
        clearInterval(heartbeat);
        removeConnection({ gameId, token });

        const disconnectedGame = await getGameById({ id: gameId });
        if (disconnectedGame && (await getPlayerMeta({ token }))) {
          const playerName =
            disconnectedGame.players[meta.playerIndex]?.name ??
            "Unknown player";

          broadcastToGame({
            gameId,
            event: "player-disconnected",
            data: { playerName },
          });

          const timer = setTimeout(() => {
            if (getGameConnectionCount(gameId) === 0) {
              markGameAbandoned({ gameId }).catch((error) =>
                captureError({ error, context: { gameId } }),
              );
            }
          }, DISCONNECT_TIMEOUT_MS);

          setDisconnectTimer({ token, timer });
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
};
