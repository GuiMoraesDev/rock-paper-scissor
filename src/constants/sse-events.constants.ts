export const SSEEvents = {
  GAME_STATE: "game-state",
  GAME_UPDATED: "game-updated",
  ROUND_RESULT: "round-result",
  GAME_FINISHED: "game-finished",
  ERROR_MSG: "error-msg",
  PLAYER_DISCONNECTED: "player-disconnected",
  PLAYER_RECONNECTING: "player-reconnecting",
  PLAYER_RECONNECTED: "player-reconnected",
  PLAYER_KICKED: "player-kicked",
  REMATCH_REQUESTED: "rematch-requested",
  REMATCH_DENIED: "rematch-denied",
  REMATCH_GAME_CREATED: "rematch-game-created",
} as const;
