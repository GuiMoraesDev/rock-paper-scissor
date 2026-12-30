import { after } from "next/server";
import { captureError } from "@/lib/monitoring";
import {
  closePlayerConnection,
  openPlayerConnection,
} from "@/server/repositories/connection.repository";
import { authenticateSSE } from "@/server/services/playerToken.service";

export const dynamic = "force-dynamic";

const HEARTBEAT_INTERVAL_MS = 15_000;

type RouteContext = { params: Promise<{ gameId: string }> };

export const GET = async (request: Request, context: RouteContext) => {
  const { gameId } = await context.params;

  const auth = await authenticateSSE({ request, gameId });
  if (!auth.success) return auth.response;
  if (request.signal.aborted) return new Response(null);

  const { meta, token } = auth;

  const encoder = new TextEncoder();
  const connectionId = crypto.randomUUID();

  const stream = new ReadableStream({
    async start(controller) {
      const player = {
        gameId,
        token,
        connectionId,
        playerIndex: meta.playerIndex,
        controller,
      };

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          clearInterval(heartbeat);
        }
      }, HEARTBEAT_INTERVAL_MS);

      let closing: Promise<void> | undefined;
      const closeConnection = () => {
        clearInterval(heartbeat);
        closing ??= closePlayerConnection(player).catch((error) =>
          captureError({ error, context: { gameId } }),
        );
        return closing;
      };
      request.signal.addEventListener("abort", closeConnection);
      after(closeConnection);

      await openPlayerConnection(player);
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
