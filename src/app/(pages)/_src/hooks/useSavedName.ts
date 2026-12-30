import { useEffect } from "react";
import { getSavedName } from "@/lib/player-profile";

type UseSavedNameParams = { fillName: (name: string) => void };

export const useSavedName = ({ fillName }: UseSavedNameParams) => {
  // biome-ignore lint/correctness/useExhaustiveDependencies: fills the field once, on the first render
  useEffect(() => {
    const name = getSavedName();
    if (name) fillName(name);
  }, []);
};
