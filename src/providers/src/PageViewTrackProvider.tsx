"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { trackAction } from "@/lib/monitoring";

type PageViewTrackProviderProps = {
  children: ReactNode;
};

export const PageViewTrackProvider = ({
  children,
}: PageViewTrackProviderProps) => {
  const pathname = usePathname();

  useEffect(() => {
    trackAction({ action: "page_view", attributes: { pathname } });
  }, [pathname]);

  return <>{children}</>;
};
