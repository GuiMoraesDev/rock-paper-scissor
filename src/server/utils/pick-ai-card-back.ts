import { CARD_BACKS, type CardBack } from "@/constants/card-backs.constants";

type PickAICardBackParams = { ownerCardBack: CardBack["id"] };

export const pickAICardBack = ({
  ownerCardBack,
}: PickAICardBackParams): CardBack["id"] => {
  const available = CARD_BACKS.filter(({ id }) => id !== ownerCardBack);

  return available[Math.floor(Math.random() * available.length)].id;
};
