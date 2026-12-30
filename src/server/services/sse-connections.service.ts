import type { Redis } from "ioredis";
import { captureError } from "@/lib/monitoring";
import { connections, type SSEController } from "../models/connections.model";
import { getRedisClient } from "../redis/client";
import { buildGameChannel } from "../redis/keys";

export type { SSEController };

type SSEMessage = { event: string; data: unknown };

type GameMessage = { gameId: string; token?: string; message?: SSEMessage };

type SendToConnectionParams = SSEMessage & { controller: SSEController };

export const sendToConnection = ({
  controller,
  event,
  data,
}: SendToConnectionParams): void => {
  controller.enqueue(
    new TextEncoder().encode(
      `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
    ),
  );
};

let subscriber: Redis | undefined;

const getSubscriber = (): Redis => {
  if (!subscriber) {
    subscriber = getRedisClient().duplicate();
    subscriber.on("message", (_channel, payload) =>
      deliverMessage(JSON.parse(payload)),
    );
  }
  return subscriber;
};

type GameConnectionParams = { gameId: string; token: string };

type ConnectionParams = GameConnectionParams & { controller: SSEController };

export const addConnection = async ({
  gameId,
  token,
  controller,
}: ConnectionParams): Promise<void> => {
  const gameConns = connections.get(gameId) ?? new Map();
  gameConns.set(token, controller);
  connections.set(gameId, gameConns);

  await getSubscriber().subscribe(buildGameChannel({ gameId }));
};

export const removeConnection = async ({
  gameId,
  token,
  controller,
}: ConnectionParams): Promise<void> => {
  const gameConns = connections.get(gameId);
  if (gameConns?.get(token) !== controller) return;

  gameConns.delete(token);
  if (gameConns.size > 0) return;

  connections.delete(gameId);
  await getSubscriber().unsubscribe(buildGameChannel({ gameId }));
};

const trySend = (params: SendToConnectionParams): boolean => {
  try {
    sendToConnection(params);
    return true;
  } catch {
    return false;
  }
};

const deliverMessage = ({ gameId, token, message }: GameMessage): void => {
  connections.get(gameId)?.forEach((controller, connectedToken) => {
    if (token && token !== connectedToken) return;

    const isSent = message && trySend({ controller, ...message });
    if (!isSent)
      removeConnection({ gameId, token: connectedToken, controller }).catch(
        (error) => captureError({ error, context: { gameId } }),
      );
  });
};

const publishMessage = async (gameMessage: GameMessage): Promise<void> => {
  await getRedisClient().publish(
    buildGameChannel(gameMessage),
    JSON.stringify(gameMessage),
  );
};

type BroadcastToGameParams = SSEMessage & { gameId: string };

export const broadcastToGame = ({
  gameId,
  ...message
}: BroadcastToGameParams): Promise<void> => publishMessage({ gameId, message });

type SendToPlayerParams = SSEMessage & GameConnectionParams;

export const sendToPlayer = ({
  gameId,
  token,
  ...message
}: SendToPlayerParams): Promise<void> =>
  publishMessage({ gameId, token, message });

type DropConnectionsParams = { gameId: string; token?: string };

export const dropConnections = (target: DropConnectionsParams): Promise<void> =>
  publishMessage(target);
