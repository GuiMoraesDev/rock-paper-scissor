import type { AIDifficulty, Game, GameState, Move } from "@/@types/game.types";
import { log, trackAction } from "@/lib/monitoring";
import { deleteGame, getGameById } from "@/server/services/game.service";
import {
  deletePlayerToken,
  deleteTokensByGame,
  findTokenByGameAndPlayer,
} from "@/server/services/playerToken.service";
import {
  broadcastToGame,
  removeConnection,
  removeGameConnections,
  sendToPlayer,
} from "@/server/services/sse-connections.service";
import { ApiError } from "@/server/utils/errors";
import { generateAIMove } from "@/server/utils/generate-ai-move";
import { sanitizeGame } from "@/server/utils/sanitize-game";

const AI_DIFFICULTIES: AIDifficulty[] = ["easy", "normal", "hard"];

type BuildAIMoveHistoryParams = { game: Game };

const buildAIMoveHistory = ({ game }: BuildAIMoveHistoryParams): Move[] => {
  const current = game.roundResults.map((r) => r.moves[0]);
  const past = game.aiMoveHistory ?? [];
  return game.aiDifficulty === "normal" ? current : [...past, ...current];
};

type MarkPlayerReadyParams = { gameId: string; playerIndex: number };

type MarkPlayerReadyResult = { game: GameState };

export const markPlayerReady = ({
  gameId,
  playerIndex,
}: MarkPlayerReadyParams): MarkPlayerReadyResult => {
  const game = getGameById({ id: gameId });
  if (!game) throw new ApiError("Game not found", 404);

  game.players[playerIndex].ready = true;
  trackAction({ action: "player_ready", attributes: { gameId, playerIndex } });

  const allReady =
    game.players.length === 2 && game.players.every((p) => p.ready);

  if (allReady) {
    game.status = "playing";
    game.currentRound = 1;
    for (const player of game.players) {
      player.move = null;
    }
    trackAction({
      action: "game_started",
      attributes: { gameId, gameType: game.aiDifficulty ? "ai" : "human" },
    });

    if (game.aiDifficulty) {
      const history = buildAIMoveHistory({ game });
      game.players[1].move = generateAIMove({
        difficulty: game.aiDifficulty,
        moveHistory: history,
        roundResults: game.roundResults,
      });
    }
  }

  return { game: sanitizeGame({ game }) };
};

type AddAIPlayerParams = { gameId: string; difficulty: AIDifficulty };

type AddAIPlayerResult = { game: GameState };

export const addAIPlayer = ({
  gameId,
  difficulty,
}: AddAIPlayerParams): AddAIPlayerResult => {
  const game = getGameById({ id: gameId });
  if (!game) throw new ApiError("Game not found", 404);

  if (game.players.length >= 2) throw new ApiError("Game is full", 409);
  if (game.status !== "waiting")
    throw new ApiError("Game already started", 409);
  if (!AI_DIFFICULTIES.includes(difficulty))
    throw new ApiError("Invalid difficulty", 400);

  game.players.push({
    id: "ai-bot",
    name: `AI (${difficulty})`,
    ready: true,
    move: null,
    score: 0,
  });
  game.aiDifficulty = difficulty;
  game.aiMoveHistory = [];

  log.info({ message: "AI player added", context: { gameId, difficulty } });
  trackAction({
    action: "ai_player_added",
    attributes: { gameId, difficulty },
  });

  return { game: sanitizeGame({ game }) };
};

type KickPlayerParams = { gameId: string };

type KickPlayerResult = { game: GameState };

export const kickPlayer = ({ gameId }: KickPlayerParams): KickPlayerResult => {
  const game = getGameById({ id: gameId });
  if (!game || game.players.length < 2)
    throw new ApiError("No player to kick", 409);
  if (game.status !== "waiting")
    throw new ApiError("Cannot kick during active game", 409);

  const kickedToken = findTokenByGameAndPlayer({ gameId, playerIndex: 1 });

  game.players.splice(1, 1);
  trackAction({ action: "player_kicked", attributes: { gameId } });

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

  return { game: sanitizeGame({ game }) };
};

type LeaveGameParams = {
  gameId: string;
  playerIndex: number;
  token: string;
  role: "OWNER" | "GUEST";
};

type LeaveGameResult =
  | { destroyed: true }
  | { destroyed: false; game: GameState };

export const leaveGame = ({
  gameId,
  playerIndex,
  token,
  role,
}: LeaveGameParams): LeaveGameResult => {
  const game = getGameById({ id: gameId });
  if (!game) throw new ApiError("Game not found", 404);

  if (role === "OWNER") {
    const playerName = game.players[playerIndex]?.name ?? "Unknown player";
    broadcastToGame({
      gameId,
      event: "player-disconnected",
      data: { playerName },
    });
    deleteTokensByGame(gameId);
    deleteGame(gameId);
    removeGameConnections(gameId);
    trackAction({ action: "player_left", attributes: { gameId, role } });
    return { destroyed: true };
  }

  game.players.splice(playerIndex, 1);
  game.status = "waiting";
  deletePlayerToken(token);
  removeConnection({ gameId, token });
  trackAction({ action: "player_left", attributes: { gameId, role } });

  return { destroyed: false, game: sanitizeGame({ game }) };
};
