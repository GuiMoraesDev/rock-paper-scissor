import { zodResolver } from "@hookform/resolvers/zod";
import { type UseFormProps, useForm } from "react-hook-form";
import type { z } from "zod";
import {
  type JoinGameSchemaProps,
  joinGameSchema,
} from "@/schemas/joinGame/schema";

type JoinGameFormValues = z.input<typeof joinGameSchema>;

type UseJoinGameValidationProps = UseFormProps<
  JoinGameFormValues,
  unknown,
  JoinGameSchemaProps
>;

export const useJoinGameValidation = (props?: UseJoinGameValidationProps) => {
  return useForm<JoinGameFormValues, unknown, JoinGameSchemaProps>({
    resolver: zodResolver(joinGameSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    ...props,
  });
};
