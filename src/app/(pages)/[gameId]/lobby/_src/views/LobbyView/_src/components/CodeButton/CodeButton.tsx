"use client";

import { useState } from "react";
import { toast } from "@/components/atoms/Toaster";
import { Window } from "@/components/atoms/Window";

type CodeButtonProps = { code: string };

export const CodeButton = ({ code }: CodeButtonProps) => {
  const [isCopied, setIsCopied] = useState(false);

  const copyCode = () =>
    navigator.clipboard.writeText(code).then(
      () => setIsCopied(true),
      () => toast.error("Couldn't copy. Read it out loud instead."),
    );

  return (
    <Window
      asChild
      className="absolute inset-x-2 top-[15.5rem] z-10 grid justify-items-center gap-1 wide:inset-x-auto wide:bottom-[7.25rem] wide:left-1/2 wide:top-auto wide:w-[23.375rem] wide:-translate-x-1/2"
    >
      <button type="button" onClick={copyCode}>
        Send this code to a friend
        <strong
          data-testid="game-code"
          className="font-normal text-[5.625rem] leading-[4.25rem] tracking-[0.375rem] text-gold [margin-right:-0.375rem]"
        >
          {code}
        </strong>
        <span aria-live="polite" className="text-soft">
          {isCopied ? "Copied!" : "Copy code"}
        </span>
      </button>
    </Window>
  );
};
