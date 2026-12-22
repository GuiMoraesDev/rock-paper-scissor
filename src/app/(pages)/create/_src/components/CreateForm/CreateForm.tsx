"use client";

import Link from "next/link";
import { Controller } from "react-hook-form";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { ROUNDS_OPTIONS } from "@/constants/rounds.constants";
import type { CreateGameSchemaProps } from "@/schemas/createGame/schema";
import { useCreateFormSteps } from "./hooks/useCreateFormSteps";
import { useCreateGameMutation } from "./hooks/useCreateGameMutation";
import { useCreateGameValidation } from "./hooks/useCreateGameValidation";

export function CreateForm() {
  const {
    register,
    handleSubmit,
    getValues,
    control,
    trigger,
    clearErrors,
    formState: { errors },
  } = useCreateGameValidation();

  const { currentStep, goToPrevStep, goToNextStep } = useCreateFormSteps({
    trigger,
    clearErrors,
  });

  const { mutate: createGame, isPending: isCreatingGame } =
    useCreateGameMutation();

  const onSubmit = (values: CreateGameSchemaProps) => {
    createGame(values);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit, (error) =>
        console.error(error, getValues()),
      )}
      className="text-center animate-bounce-in w-full max-w-lg py-12 px-8 h-full flex grow items-center justify-between"
    >
      <section
        data-hidden={currentStep !== 1}
        className="hidden flex-col gap-6 items-center justify-between w-full data-[hidden=false]:flex"
      >
        <div className="flex flex-col gap-4 justify-center w-full">
          <h2 className="font-fun text-3xl md:text-4xl text-rps-blue">
            What&apos;s your name?
          </h2>

          <Input
            data-testid="name-input"
            placeholder="Enter your name..."
            autoFocus
            focusColor="blue"
            {...register("playerName")}
          />

          <p className="text-red-600 text-sm w-full text-start">
            {errors.playerName?.message}
          </p>
        </div>

        <footer className="flex gap-4">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="whitespace-nowrap inline-flex items-center leading-none animate-slide-in-left hover:text-rps-blue"
          >
            <Link href="/">← Back to home</Link>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            data-testid="next-step-button"
            className="whitespace-nowrap inline-flex items-center leading-none animate-slide-in-right hover:text-rps-blue"
            onClick={goToNextStep}
          >
            Next →
          </Button>
        </footer>
      </section>

      <section
        data-hidden={currentStep !== 2}
        className="hidden flex-col gap-6 items-center justify-between w-full data-[hidden=false]:flex"
      >
        <h2 className="font-fun text-3xl md:text-4xl text-rps-blue">
          How many rounds?
        </h2>

        <Controller
          name="rounds"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              {ROUNDS_OPTIONS.map((rounds) => (
                <Button
                  key={rounds}
                  data-testid={`rounds-${rounds}`}
                  variant={
                    rounds === 1 ? "yellow" : rounds === 3 ? "red" : "blue"
                  }
                  className="border-4 opacity-100 [&:has(input:not(:checked))]:border-transparent [&:has(input:not(:checked))]:opacity-85"
                  asChild
                >
                  <label
                    htmlFor={`rounds-${rounds}`}
                    className="flex flex-col gap-2"
                  >
                    <input
                      type="radio"
                      hidden
                      id={`rounds-${rounds}`}
                      value={rounds}
                      checked={field.value === rounds}
                      onChange={() => field.onChange(rounds)}
                      className="peer"
                    />

                    <span className="text-4xl md:text-5xl block">
                      {rounds === 1 ? "⚡" : rounds === 3 ? "🔥" : "💀"}
                    </span>

                    <p className="text-2xl">
                      {rounds} {rounds === 1 ? "Round" : "Rounds"}
                    </p>
                  </label>
                </Button>
              ))}
            </div>
          )}
        />
        <p className="text-red-600 text-sm w-full text-start">
          {errors.rounds?.message}
        </p>

        <footer className="flex gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={goToPrevStep}
            className="whitespace-nowrap inline-flex items-center leading-none animate-slide-in-left hover:text-rps-blue"
          >
            ← Back to name
          </Button>

          <Button
            variant="ghost"
            size="sm"
            data-testid="create-game-button"
            type="submit"
            disabled={isCreatingGame}
            className="whitespace-nowrap inline-flex items-center leading-none animate-slide-in-right hover:text-rps-blue"
          >
            {isCreatingGame ? "Creating..." : "Create game →"}
          </Button>
        </footer>
      </section>
    </form>
  );
}
