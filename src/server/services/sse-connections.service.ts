import { connections, type SSEController } from "../models/connections.model";

const formatSSEMessage = (event: string, data: unknown) => {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
};

type GameConnectionParams = { gameId: string; token: string };

type AddConnectionParams = GameConnectionParams & { controller: SSEController };

export const addConnection = ({
  gameId,
  token,
  controller,
}: AddConnectionParams) => {
  let gameConns = connections.get(gameId);
  if (!gameConns) {
    gameConns = new Map();
    connections.set(gameId, gameConns);
  }
  gameConns.set(token, controller);
};

export const removeConnection = ({ gameId, token }: GameConnectionParams) => {
  const gameConns = connections.get(gameId);
  if (!gameConns) return;
  gameConns.delete(token);
  if (gameConns.size === 0) {
    connections.delete(gameId);
  }
};

export const hasConnection = ({ gameId, token }: GameConnectionParams) => {
  return connections.get(gameId)?.has(token) ?? false;
};

export const getGameConnectionCount = (gameId: string) => {
  return connections.get(gameId)?.size ?? 0;
};

type BroadcastToGameParams = { gameId: string; event: string; data: unknown };

export const broadcastToGame = ({
  gameId,
  event,
  data,
}: BroadcastToGameParams) => {
  const gameConns = connections.get(gameId);
  if (!gameConns) return;

  const message = formatSSEMessage(event, data);
  const encoder = new TextEncoder();
  const encoded = encoder.encode(message);

  const staleTokens: string[] = [];
  gameConns.forEach((controller, token) => {
    try {
      controller.enqueue(encoded);
    } catch {
      staleTokens.push(token);
    }
  });
  staleTokens.forEach((token) => {
    gameConns.delete(token);
  });
};

type SendToPlayerParams = GameConnectionParams & {
  event: string;
  data: unknown;
};

export const sendToPlayer = ({
  gameId,
  token,
  event,
  data,
}: SendToPlayerParams) => {
  const gameConns = connections.get(gameId);
  if (!gameConns) return;

  const controller = gameConns.get(token);
  if (!controller) return;

  const message = formatSSEMessage(event, data);
  const encoder = new TextEncoder();

  try {
    controller.enqueue(encoder.encode(message));
  } catch {
    // Controller closed — remove stale connection
    gameConns.delete(token);
  }
};

type MoveConnectionsToGameParams = { oldGameId: string; newGameId: string };

export const moveConnectionsToGame = ({
  oldGameId,
  newGameId,
}: MoveConnectionsToGameParams) => {
  const oldConns = connections.get(oldGameId);
  if (!oldConns) return;

  let newConns = connections.get(newGameId);
  if (!newConns) {
    newConns = new Map();
    connections.set(newGameId, newConns);
  }

  oldConns.forEach((controller, token) => {
    newConns.set(token, controller);
  });

  connections.delete(oldGameId);
};

export const removeGameConnections = (gameId: string) => {
  connections.delete(gameId);
};
