export type PlayerRole = "OWNER" | "GUEST";

export type PlayerMeta = {
  gameId: string;
  playerIndex: number;
  role: PlayerRole;
};
