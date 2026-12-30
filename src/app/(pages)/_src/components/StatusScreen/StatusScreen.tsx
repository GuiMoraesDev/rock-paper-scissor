"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { Button } from "@/components/atoms/Button";
import { focusOnMount } from "@/utils/focus-on-mount";
import { StageWindow } from "../StageWindow";
import { TickStage } from "../TickStage";

type Props = ComponentProps<"h1"> & {
  title: string;
  message: string;
  line: string;
};

export const StatusScreen = ({ title, message, line, ...props }: Props) => (
  <TickStage line={line} isUpset>
    <StageWindow>
      <h1
        ref={focusOnMount}
        tabIndex={-1}
        className="text-gold outline-none"
        {...props}
      >
        {title}
      </h1>
      <p>{message}</p>
      <Button asChild variant="main">
        <Link href="/">Back to Home</Link>
      </Button>
    </StageWindow>
  </TickStage>
);
