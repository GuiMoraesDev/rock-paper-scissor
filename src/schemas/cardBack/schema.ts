import { z } from "zod";
import { CARD_BACKS } from "@/constants/card-backs.constants";

export const cardBackSchema = z
  .enum(CARD_BACKS.map(({ id }) => id))
  .default(CARD_BACKS[0].id);
