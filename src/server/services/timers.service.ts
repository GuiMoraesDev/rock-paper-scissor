import type { Token } from "@/@types/game.types";
import { disconnectTimers } from "../models/disconnectTimers.model";

type SetDisconnectTimerParams = { token: Token; timer: NodeJS.Timeout };

export const setDisconnectTimer = ({
  token,
  timer,
}: SetDisconnectTimerParams) => {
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
