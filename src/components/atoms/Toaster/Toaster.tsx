"use client";

import { Toaster as Sonner } from "sonner";
import { windowVariants } from "@/components/atoms/Window";

export const Toaster = () => (
  <Sonner
    position="top-center"
    toastOptions={{
      unstyled: true,
      classNames: {
        toast: windowVariants({
          className: "flex w-full items-center gap-3 font-fun",
        }),
        error: "text-peach",
      },
    }}
  />
);
