import { NextResponse } from "next/server";
import { captureApiError } from "@/app/api/_lib/capture-error";
import { createGame } from "@/lib/modules/Create/create.repository";
import { createGameSchema } from "@/schemas/createGame/schema";

export const POST = async (request: Request) => {
  try {
    const { playerName, rounds } = await request.json();

    createGameSchema.parse({ playerName, rounds });

    const result = createGame({ playerName, rounds });

    console.log(`Game ${result.gameId} created by ${playerName}`);

    return NextResponse.json(result);
  } catch (error) {
    captureApiError({ error });

    console.error("Error creating game:", error);

    return NextResponse.json(
      { error: "Failed to create game" },
      { status: 500 },
    );
  }
};
