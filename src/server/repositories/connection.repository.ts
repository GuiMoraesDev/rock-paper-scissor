import type { Game } from "@/@types/game.types";
import { captureError } from "@/lib/monitoring";
import { getGameById, markGameAbandoned } from "@/server/services/game.service";
import { getPlayerMeta } from "@/server/services/playerToken.service";
import {
  addConnection,
  broadcastToGame,
  getGameConnectionCount,
  hasConnection,
  removeConnection,
  type SSEController,
  sendToPlayer,
} from "@/server/services/sse-connections.service";
import {
  clearDisconnectTimer,
  getDisconnectTimer,
  setDisconnectTimer,
} from "@/server/services/timers.service";
import { sanitizeGame } from "@/server/utils/sanitize-game";

const DISCONNECT_TIMEOUT_MS = 30_000;

type PlayerGameParams = { game: Game; playerIndex: number };

const buildPlayerView = ({ game, playerIndex }: PlayerGameParams) => {
  const view = sanitizeGame({
    game,
    revealMoves: game.status === "round-result" || game.status === "finished",
  });
  view.players[playerIndex].move = game.players[playerIndex].move ?? undefined;
  return view;
};

const findReconnectingOpponentName = ({
  game,
  playerIndex,
}: PlayerGameParams): string | null => {
  const opponent = game.players[1 - playerIndex];
  const isAway = opponent && getDisconnectTimer(opponent.id);

  return isAway && game.status !== "finished" ? opponent.name : null;
};

type PlayerParams = { gameId: string; token: string; playerIndex: number };

type PlayerConnectionParams = PlayerParams & { controller: SSEController };

export const openPlayerConnection = async ({
  gameId,
  token,
  playerIndex,
  controller,
}: PlayerConnectionParams): Promise<void> => {
  clearDisconnectTimer(token);
  broadcastToGame({ gameId, event: "player-reconnected", data: {} });
  addConnection({ gameId, token, controller });

  const game = await getGameById({ id: gameId });
  if (!game?.players[playerIndex]) return;

  sendToPlayer({
    gameId,
    token,
    event: "game-state",
    data: {
      game: buildPlayerView({ game, playerIndex }),
      playerIndex,
      reconnectingPlayerName: findReconnectingOpponentName({
        game,
        playerIndex,
      }),
    },
  });
};

const findAbsentPlayerGame = async ({
  gameId,
  token,
}: PlayerParams): Promise<Game | undefined> => {
  const game = await getGameById({ id: gameId });
  const isMember = game && (await getPlayerMeta({ token }));

  return isMember && !hasConnection({ gameId, token }) ? game : undefined;
};

const endReconnectWait = async (player: PlayerParams): Promise<void> => {
  const { gameId, token, playerIndex } = player;
  clearDisconnectTimer(token);

  if (getGameConnectionCount(gameId) === 0) {
    await markGameAbandoned({ gameId });
    return;
  }

  const game = await findAbsentPlayerGame(player);
  if (!game) return;
  if (game.status === "finished" && game.rematchRequestedBy === undefined)
    return;

  broadcastToGame({
    gameId,
    event: "player-disconnected",
    data: { playerName: game.players[playerIndex].name },
  });
};

export const closePlayerConnection = async ({
  controller,
  ...player
}: PlayerConnectionParams): Promise<void> => {
  const { gameId, token, playerIndex } = player;
  removeConnection({ gameId, token, controller });

  const game = await findAbsentPlayerGame(player);
  if (!game) return;

  setDisconnectTimer({
    token,
    timer: setTimeout(() => {
      endReconnectWait(player).catch((error) =>
        captureError({ error, context: { gameId } }),
      );
    }, DISCONNECT_TIMEOUT_MS),
  });

  if (game.status === "finished") return;

  broadcastToGame({
    gameId,
    event: "player-reconnecting",
    data: { playerName: game.players[playerIndex].name },
  });
};
