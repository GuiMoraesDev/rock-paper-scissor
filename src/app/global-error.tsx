"use client";

import { useEffect } from "react";
import { Button } from "@/components/atoms/Button";
import { Window } from "@/components/atoms/Window";
import { captureError } from "@/lib/monitoring";
import "@/styles/globals.css";

type Props = { error: Error & { digest?: string } };

export default function GlobalError({ error }: Props) {
  useEffect(() => {
    captureError({ error });
  }, [error]);

  return (
    <html lang="en">
      <body className="grid min-h-svh place-items-center bg-night font-fun text-3xl leading-7 text-cream">
        <Window className="grid gap-3 text-center">
          <h1 className="text-gold">Something broke</h1>
          <p>Please start again.</p>
          <Button asChild variant="main">
            <a href="/">Back to Home</a>
          </Button>
        </Window>
      </body>
    </html>
  );
}
