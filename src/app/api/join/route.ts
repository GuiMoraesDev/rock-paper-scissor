import { NextResponse } from "next/server";
import { joinGame } from "@/lib/repositories/join.repository";
import { broadcastToGame } from "@/lib/services/sse-connections.service";
import { handleApiError } from "@/lib/utils/capture-error";
import { joinGameSchema } from "@/schemas/joinGame/schema";

export const POST = async (request: Request) => {
  try {
    const body = await request.json();
    const parsed = joinGameSchema.parse(body);
    const result = joinGame(parsed);

    broadcastToGame({
      gameId: result.gameId,
      event: "game-updated",
      data: { game: result.game },
    });

    console.log(`${parsed.playerName} joined game ${result.gameId}`);

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to join game" });
  }
};
