import { Slot } from "@radix-ui/react-slot";
import type { ComponentProps } from "react";
import { tv, type VariantProps } from "tailwind-variants";

export const buttonVariants = tv({
  base: [
    "inline-flex items-center justify-center text-center",
    "cursor-pointer active:brightness-90",
    "disabled:cursor-not-allowed disabled:bg-indigo-faded disabled:bg-none disabled:text-soft-faded disabled:shadow-button-disabled",
    "aria-disabled:cursor-not-allowed aria-disabled:bg-indigo-faded aria-disabled:text-soft-faded aria-disabled:shadow-button-disabled",
  ],
  variants: {
    variant: {
      plain: "bg-indigo-light text-cream shadow-button hover:bg-indigo-hover",
      main: [
        "bg-[linear-gradient(#fce69c_0_30%,#f8d46c_30%_62%,#eebc58_62%)] text-ink shadow-button-main [text-shadow:none]",
        "hover:bg-[linear-gradient(#fff0b4_0_30%,#fce08c_30%_62%,#f4c868_62%)]",
      ],
    },
    size: {
      md: "min-h-[3.25rem] px-3.5 pb-2.5 pt-2",
      icon: "size-11 shrink-0",
    },
  },
  defaultVariants: {
    variant: "plain",
    size: "md",
  },
});

type Props = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export function Button({
  variant,
  size,
  asChild = false,
  className,
  ...props
}: Props) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      type="button"
      data-sound="tap"
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  );
}
