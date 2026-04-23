export type SSEController = ReadableStreamDefaultController;

export type GameConnections = Map<string, SSEController>;

export const connections = new Map<string, GameConnections>();
