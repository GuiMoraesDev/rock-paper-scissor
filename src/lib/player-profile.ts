import { ART_STYLES, type ArtStyle } from "@/constants/art-styles.constants";
import { CARD_BACKS, type CardBack } from "@/constants/card-backs.constants";

const NAME_KEY = "rps-player-name";
const CARD_BACK_KEY = "rps-card-back";

type ReadItemParams = { key: string };

const readItem = ({ key }: ReadItemParams) => {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};

type SaveItemParams = { key: string; value: string };

const saveItem = ({ key, value }: SaveItemParams) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
};

export const getSavedName = () => readItem({ key: NAME_KEY });

type SaveNameParams = { name: string };

export const saveName = ({ name }: SaveNameParams) =>
  saveItem({ key: NAME_KEY, value: name });

export const getSavedCardBack = (): CardBack => {
  const savedId = readItem({ key: CARD_BACK_KEY });

  return CARD_BACKS.find(({ id }) => id === savedId) ?? CARD_BACKS[0];
};

type SaveCardBackParams = { cardBack: CardBack };

export const saveCardBack = ({ cardBack }: SaveCardBackParams) =>
  saveItem({ key: CARD_BACK_KEY, value: cardBack.id });

const MUTED_KEY = "rps16-muted";

export const getSavedMuted = () => readItem({ key: MUTED_KEY }) === "1";

type SaveMutedParams = { muted: boolean };

export const saveMuted = ({ muted }: SaveMutedParams) =>
  saveItem({ key: MUTED_KEY, value: muted ? "1" : "" });

export const subscribeToProfile = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

const ART_STYLE_KEY = "rps-art-style";

export const getSavedArtStyle = (): ArtStyle => {
  const savedId = readItem({ key: ART_STYLE_KEY });

  return ART_STYLES.find(({ id }) => id === savedId) ?? ART_STYLES[0];
};

type SaveArtStyleParams = { artStyle: ArtStyle };

export const saveArtStyle = ({ artStyle }: SaveArtStyleParams) => {
  saveItem({ key: ART_STYLE_KEY, value: artStyle.id });
  window.dispatchEvent(new Event("storage"));
};

const CARD_FOUND_KEY = "rps-card-found";

export const getSavedCardFound = () =>
  readItem({ key: CARD_FOUND_KEY }) === "1";

export const saveCardFound = () => {
  saveItem({ key: CARD_FOUND_KEY, value: "1" });
  window.dispatchEvent(new Event("storage"));
};
