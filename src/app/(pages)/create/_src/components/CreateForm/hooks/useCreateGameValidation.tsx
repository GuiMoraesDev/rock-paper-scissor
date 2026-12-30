import { zodResolver } from "@hookform/resolvers/zod";
import { type UseFormProps, useForm } from "react-hook-form";
import type { z } from "zod";
import {
  type CreateGameSchemaProps,
  createGameSchema,
} from "@/schemas/createGame/schema";

type CreateGameFormValues = z.input<typeof createGameSchema>;

type UseCreateGameValidationProps = UseFormProps<
  CreateGameFormValues,
  unknown,
  CreateGameSchemaProps
>;

export const useCreateGameValidation = (
  props?: UseCreateGameValidationProps,
) => {
  return useForm<CreateGameFormValues, unknown, CreateGameSchemaProps>({
    resolver: zodResolver(createGameSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    ...props,
  });
};
