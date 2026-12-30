import type { Token } from "@/@types/game.types";
import { disconnectTimers } from "../models/disconnectTimers.model";

export const clearDisconnectTimer = (token: Token) => {
  const timer = disconnectTimers.get(token);

  if (timer) {
    clearTimeout(timer);
    disconnectTimers.delete(token);
  }
};

type SetDisconnectTimerParams = { token: Token; timer: NodeJS.Timeout };

export const setDisconnectTimer = ({
  token,
  timer,
}: SetDisconnectTimerParams) => {
  clearDisconnectTimer(token);
  disconnectTimers.set(token, timer);
};

export const getDisconnectTimer = (token: Token) => {
  return disconnectTimers.get(token);
};
