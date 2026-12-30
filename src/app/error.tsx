"use client";

import { useEffect } from "react";
import { captureError } from "@/lib/monitoring";
import { StatusScreen } from "./(pages)/_src/components/StatusScreen";

type Props = { error: Error & { digest?: string } };

export default function ErrorPage({ error }: Props) {
  useEffect(() => {
    captureError({ error });
  }, [error]);

  return (
    <StatusScreen
      title="Something broke"
      message="The game hit a problem. Please start again."
      line="Not my fault."
    />
  );
}
