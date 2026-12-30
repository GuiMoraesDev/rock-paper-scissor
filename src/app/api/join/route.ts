import { NextResponse } from "next/server";
import { joinGameSchema } from "@/schemas/joinGame/schema";
import { joinGame } from "@/server/repositories/join.repository";
import { broadcastToGame } from "@/server/services/sse-connections.service";
import { handleApiError } from "@/server/utils/capture-error";

export const POST = async (request: Request) => {
  try {
    const body = await request.json();
    const parsed = joinGameSchema.parse(body);
    const result = await joinGame(parsed);

    await broadcastToGame({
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
