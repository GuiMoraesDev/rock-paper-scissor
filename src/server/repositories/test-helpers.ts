import { createGame } from "./create.repository";
import { joinGame } from "./join.repository";

type StartTwoPlayerGameParams = { rounds: number; hasTimer?: boolean };

export const startTwoPlayerGame = async ({
  rounds,
  hasTimer = true,
}: StartTwoPlayerGameParams): Promise<string> => {
  const { gameId } = await createGame({
    playerName: "Ana",
    rounds,
    cardBack: "moon",
    hasTimer,
  });
  await joinGame({ gameId, playerName: "Bia", cardBack: "egg" });
  return gameId;
};
