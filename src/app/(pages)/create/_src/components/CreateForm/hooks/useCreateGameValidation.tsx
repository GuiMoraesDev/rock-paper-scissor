import { zodResolver } from "@hookform/resolvers/zod";
import { type UseFormProps, useForm } from "react-hook-form";
import {
  type CreateGameFormProps,
  type CreateGameSchemaProps,
  createGameSchema,
} from "@/schemas/createGame/schema";

type UseCreateGameValidationProps = UseFormProps<
  CreateGameFormProps,
  unknown,
  CreateGameSchemaProps
>;

export const useCreateGameValidation = (
  props?: UseCreateGameValidationProps,
) => {
  return useForm<CreateGameFormProps, unknown, CreateGameSchemaProps>({
    resolver: zodResolver(createGameSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    ...props,
  });
};
