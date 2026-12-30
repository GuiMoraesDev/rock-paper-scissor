export const CARD_BACKS = [
  { id: "coin", name: "Lucky the coin" },
  { id: "egg", name: "Sunny the egg" },
  { id: "moon", name: "Dozy the moon" },
  { id: "ghost", name: "Boo the ghost" },
] as const;

export type CardBack = (typeof CARD_BACKS)[number];
