import { useEffect, useState } from "react";
import { CARD_BACKS, type CardBack } from "@/constants/card-backs.constants";
import { getSavedCardBack, saveCardBack } from "@/lib/player-profile";

type TurnCardBackParams = { by: 1 | -1 };

export const useCardBack = () => {
  const [cardBack, setCardBack] = useState<CardBack>(CARD_BACKS[0]);

  useEffect(() => setCardBack(getSavedCardBack()), []);

  const turnCardBack = ({ by }: TurnCardBackParams) => {
    const next =
      (CARD_BACKS.indexOf(cardBack) + by + CARD_BACKS.length) %
      CARD_BACKS.length;

    setCardBack(CARD_BACKS[next]);
    saveCardBack({ cardBack: CARD_BACKS[next] });
  };

  return { cardBack, turnCardBack };
};
