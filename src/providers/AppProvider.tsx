import type { ReactNode } from "react";
import { PageViewTrackProvider } from "./src/PageViewTrackProvider";
import { QueryProvider } from "./src/QueryProvider";

export const AppProvider = ({ children }: { children: ReactNode }) => {
  return (
    <QueryProvider>
      <PageViewTrackProvider>{children}</PageViewTrackProvider>
    </QueryProvider>
  );
};
