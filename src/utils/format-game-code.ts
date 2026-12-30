export const GAME_CODE_LENGTH = 6;

type FormatGameCodeParams = { text: string };

export const formatGameCode = ({ text }: FormatGameCodeParams) =>
  text
    .toUpperCase()
    .replace(/[^A-HJ-NP-Z2-9]/g, "")
    .slice(0, GAME_CODE_LENGTH);
