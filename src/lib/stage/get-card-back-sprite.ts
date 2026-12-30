import type { Player } from "@/@types/game.types";
import type { SpriteName } from "./stage.types";

type GetCardBackSpriteParams = {
  players: Pick<Player, "cardBack">[];
  playerIndex: number;
};

export const getCardBackSprite = ({
  players,
  playerIndex,
}: GetCardBackSpriteParams): SpriteName => {
  const { cardBack } = players[playerIndex];
  const isRepeated = playerIndex === 1 && players[0].cardBack === cardBack;

  return isRepeated ? `back-${cardBack}-alt` : `back-${cardBack}`;
};
