import type { Token } from "@/@types/game.types";
import { disconnectTimers } from "../models/disconnectTimers.model";

export const setDisconnectTimer = (token: Token, timer: NodeJS.Timeout) => {
  disconnectTimers.set(token, timer);
};

export const clearDisconnectTimer = (token: Token) => {
  const timer = disconnectTimers.get(token);

  if (timer) {
    clearTimeout(timer);
    disconnectTimers.delete(token);
  }
};

export const getDisconnectTimer = (token: Token) => {
  return disconnectTimers.get(token);
};
