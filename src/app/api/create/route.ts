import { NextResponse } from "next/server";
import { createGameSchema } from "@/schemas/createGame/schema";
import { createGame } from "@/server/repositories/create.repository";
import { handleApiError } from "@/server/utils/capture-error";

export const POST = async (request: Request) => {
  try {
    const body = await request.json();
    const parsed = createGameSchema.parse(body);
    const result = await createGame(parsed);

    console.log(`Game ${result.gameId} created by ${parsed.playerName}`);

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError({ error, fallback: "Failed to create game" });
  }
};
