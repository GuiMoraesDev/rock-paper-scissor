type GenerateGameIdParams = { isUnique: (id: string) => boolean };

export const generateGameId = ({ isUnique }: GenerateGameIdParams): string => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);

  for (let attempt = 0; attempt < 100; attempt++) {
    crypto.getRandomValues(bytes);
    const id = Array.from(bytes, (b) => chars[b % chars.length]).join("");
    if (isUnique(id)) return id;
  }

  throw new Error("Failed to generate unique game ID after maximum attempts");
};
