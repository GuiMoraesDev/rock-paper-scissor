export const REACTION_COOLDOWN_MS = 2000;

export const REACTIONS = [
  { id: "nice-one", line: "Nice one!" },
  { id: "oof", line: "Oof." },
  { id: "again", line: "Again?" },
  { id: "too-slow", line: "Too slow!" },
  { id: "lucky", line: "Lucky." },
  { id: "good-game", line: "Good game." },
] as const;

export type Reaction = (typeof REACTIONS)[number];
