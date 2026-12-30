import { Slot } from "@radix-ui/react-slot";
import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const windowVariants = tv({
  base: [
    "border-[0.625rem] border-solid border-transparent p-3 text-cream",
    "[border-image:url(/art/classic/frame.png)_8/1rem] [image-rendering:pixelated]",
    "bg-indigo bg-[url(/art/classic/weave.png)] bg-[length:24.375rem_100%] [background-clip:padding-box]",
  ],
});

type Props = ComponentProps<"section"> & { asChild?: boolean };

export const Window = ({ asChild = false, className, ...props }: Props) => {
  const Comp = asChild ? Slot : "section";

  return <Comp className={windowVariants({ className })} {...props} />;
};
