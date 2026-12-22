import { createGame } from "./create.repository";
import { joinGame } from "./join.repository";

type StartTwoPlayerGameParams = { rounds: number };

export const startTwoPlayerGame = async ({
  rounds,
}: StartTwoPlayerGameParams): Promise<string> => {
  const { gameId } = await createGame({ playerName: "Ana", rounds });
  await joinGame({ gameId, playerName: "Bia" });
  return gameId;
};
