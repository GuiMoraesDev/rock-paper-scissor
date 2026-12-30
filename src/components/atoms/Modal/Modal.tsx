"use client";

import {
  type ComponentProps,
  type MouseEvent,
  useLayoutEffect,
  useRef,
} from "react";
import { Window } from "@/components/atoms/Window";

type Props = ComponentProps<"dialog"> & {
  open: boolean;
  onClose: () => void;
};

export const Modal = ({
  open,
  onClose,
  children,
  className,
  ...props
}: Props) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  if (!open) return null;

  const closeOnBackdrop = ({ target, currentTarget }: MouseEvent) => {
    if (target === currentTarget) onClose();
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape closes a native dialog
    <dialog
      ref={dialogRef}
      data-testid="modal-backdrop"
      className="flex h-full max-h-none w-full max-w-none overflow-y-auto bg-night/70 p-2"
      onClick={closeOnBackdrop}
      onClose={onClose}
      {...props}
    >
      <Window className={`m-auto ${className ?? ""}`}>{children}</Window>
    </dialog>
  );
};
