import { NextResponse } from "next/server";
import { createGame } from "@/lib/repositories/create.repository";
import { handleApiError } from "@/lib/utils/capture-error";
import { createGameSchema } from "@/schemas/createGame/schema";

export const POST = async (request: Request) => {
  try {
    const body = await request.json();
    const parsed = createGameSchema.parse(body);
    const result = createGame(parsed);

    console.log(`Game ${result.gameId} created by ${parsed.playerName}`);

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to create game" });
  }
};
