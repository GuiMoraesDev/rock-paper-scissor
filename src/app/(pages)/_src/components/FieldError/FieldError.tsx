import type { ComponentProps } from "react";

type Props = ComponentProps<"p">;

export const FieldError = (props: Props) => (
  <p role="alert" className="min-h-7 text-peach" {...props} />
);
