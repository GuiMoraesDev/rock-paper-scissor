import type { ComponentProps } from "react";
import { Input } from "@/components/atoms/Input";
import { FieldError } from "../FieldError";

const NAME_MAX_LENGTH = 20;

type Props = ComponentProps<typeof Input> & { error?: string };

export const NameStep = ({ error, ...props }: Props) => (
  <>
    <h1 id="name-label" className="text-gold">
      What&apos;s your name?
    </h1>
    <Input
      data-testid="name-input"
      aria-labelledby="name-label"
      aria-describedby="name-error"
      aria-invalid={Boolean(error)}
      autoComplete="nickname"
      maxLength={NAME_MAX_LENGTH}
      autoFocus
      {...props}
    />
    <FieldError id="name-error">{error}</FieldError>
  </>
);
