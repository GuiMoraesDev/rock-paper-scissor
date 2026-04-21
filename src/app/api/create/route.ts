import { NextResponse } from "next/server";
import type { Game } from "@/@types/game.types";
import { createGameSchema } from "@/schemas/createGame/schema";
import { createPlayerToken } from "../_lib/auth";
import { captureApiError } from "../_lib/capture-error";
import { generateGameId, sanitizeGame } from "../_lib/game.logic";
import { saveGame, savePlayerToken } from "../_lib/game.repository";

export const POST = async (request: Request) => {
  try {
    const { playerName, rounds } = await request.json();

    createGameSchema.parse({
      playerName,
      rounds,
    });
    const gameId = generateGameId();
    const playerToken = createPlayerToken(gameId, 0);

    const game: Game = {
      id: gameId,
      rounds,
      currentRound: 1,
      players: [
        {
          id: playerToken,
          name: playerName,
          ready: false,
          move: null,
          score: 0,
        },
      ],
      roundResults: [],
      status: "waiting",
    };

    saveGame(gameId, game);
    savePlayerToken(playerToken, {
      gameId,
      playerIndex: 0,
      role: "OWNER",
    });

    console.log(`Game ${gameId} created by ${playerName}`);

    return NextResponse.json({
      gameId,
      playerToken,
      game: sanitizeGame({ game }),
    });
  } catch (error) {
    captureApiError({ error });
    console.error("Error creating game:", error);
    return NextResponse.json(
      { error: "Failed to create game" },
      { status: 500 },
    );
  }
};
