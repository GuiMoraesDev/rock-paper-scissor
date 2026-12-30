import { useSyncExternalStore } from "react";
import { ART_STYLES } from "@/constants/art-styles.constants";
import { getSavedArtStyle, subscribeToProfile } from "@/lib/player-profile";

export const useArtStyle = () =>
  useSyncExternalStore(
    subscribeToProfile,
    getSavedArtStyle,
    () => ART_STYLES[0],
  );
