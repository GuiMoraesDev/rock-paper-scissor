import type { Game } from "@/@types/game.types";
import { getGameById, markGameAbandoned } from "@/server/services/game.service";
import {
  isPlayerAway,
  isPlayerOnline,
  markPlayerAway,
  markPlayerGone,
  markPlayerOnline,
} from "@/server/services/player-presence.service";
import { getPlayerMeta } from "@/server/services/playerToken.service";
import {
  addConnection,
  broadcastToGame,
  removeConnection,
  type SSEController,
  sendToConnection,
  sendToPlayer,
} from "@/server/services/sse-connections.service";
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

const findReconnectingOpponentName = async ({
  game,
  playerIndex,
}: PlayerGameParams): Promise<string | null> => {
  const opponent = game.players[1 - playerIndex];
  const isAway = opponent && (await isPlayerAway({ token: opponent.id }));

  return isAway && game.status !== "finished" ? opponent.name : null;
};

type PlayerParams = {
  gameId: string;
  token: string;
  connectionId: string;
  playerIndex: number;
};

type PlayerConnectionParams = PlayerParams & { controller: SSEController };

export const openPlayerConnection = async ({
  gameId,
  token,
  connectionId,
  playerIndex,
  controller,
}: PlayerConnectionParams): Promise<void> => {
  await markPlayerOnline({ token, connectionId });
  await addConnection({ gameId, token, controller });

  const game = await getGameById({ id: gameId });
  if (!game?.players[playerIndex]) return;

  const reconnectingPlayerName = await findReconnectingOpponentName({
    game,
    playerIndex,
  });
  sendToConnection({
    controller,
    event: "game-state",
    data: {
      game: buildPlayerView({ game, playerIndex }),
      playerIndex,
      reconnectingPlayerName,
    },
  });

  const opponent = game.players[1 - playerIndex];
  if (opponent)
    await sendToPlayer({
      gameId,
      token: opponent.id,
      event: "player-reconnected",
      data: {},
    });
};

const findPlayerGame = async ({
  gameId,
  token,
}: PlayerParams): Promise<Game | undefined> => {
  const game = await getGameById({ id: gameId });

  return game && (await getPlayerMeta({ token })) ? game : undefined;
};

type HasOnlinePlayerParams = { game: Game };

const hasOnlinePlayer = async ({
  game,
}: HasOnlinePlayerParams): Promise<boolean> => {
  const presences = await Promise.all(
    game.players.map(({ id }) => isPlayerOnline({ token: id })),
  );
  return presences.includes(true);
};

const endReconnectWait = async (player: PlayerParams): Promise<void> => {
  const { gameId, playerIndex } = player;
  if (!(await markPlayerGone(player))) return;

  const game = await findPlayerGame(player);
  if (!game) return;

  if (!(await hasOnlinePlayer({ game }))) {
    await markGameAbandoned({ gameId });
    return;
  }
  if (game.status === "finished" && game.rematchRequestedBy === undefined)
    return;

  await broadcastToGame({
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
  await removeConnection({ gameId, token, controller });
  if (!(await markPlayerAway(player))) return;

  const game = await findPlayerGame(player);
  if (!game) return;

  if (game.status !== "finished")
    await broadcastToGame({
      gameId,
      event: "player-reconnecting",
      data: { playerName: game.players[playerIndex].name },
    });

  await new Promise((resolve) => setTimeout(resolve, DISCONNECT_TIMEOUT_MS));
  await endReconnectWait(player);
};
