"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Controller } from "react-hook-form";
import { Button } from "@/components/atoms/Button";
import { saveName } from "@/lib/player-profile";
import { playSound } from "@/lib/sound/play-sound";
import { CardBackPicker } from "../../../../_src/components/CardBackPicker";
import { NameStep } from "../../../../_src/components/NameStep";
import { StageWindow } from "../../../../_src/components/StageWindow";
import { TickStage } from "../../../../_src/components/TickStage";
import { useCardBack } from "../../../../_src/hooks/useCardBack";
import { useSavedName } from "../../../../_src/hooks/useSavedName";
import { RoundsPicker } from "../RoundsPicker";
import { TimerToggle } from "../TimerToggle";
import { useCreateGameMutation } from "./hooks/useCreateGameMutation";
import { useCreateGameValidation } from "./hooks/useCreateGameValidation";

export const CreateForm = () => {
  const [step, setStep] = useState<"name" | "rounds">("name");
  const { cardBack, turnCardBack } = useCardBack();
  const {
    register,
    handleSubmit,
    control,
    trigger,
    getValues,
    setValue,
    watch,
    formState: { errors },
  } = useCreateGameValidation({
    defaultValues: { playerName: "", rounds: 3, hasTimer: true },
  });
  const { mutate: createGame, isPending } = useCreateGameMutation();
  useSavedName({ fillName: (name) => setValue("playerName", name) });

  const goToRounds = async () => {
    if (!(await trigger("playerName", { shouldFocus: true })))
      return playSound({ name: "error" });

    saveName({ name: getValues("playerName") });
    setStep("rounds");
  };

  const submitStep = (event: FormEvent) => {
    event.preventDefault();
    if (step === "name") return goToRounds();

    return handleSubmit((values) =>
      createGame({ ...values, cardBack: cardBack.id }),
    )();
  };

  const describeMood = () => {
    if (errors.playerName) return "Nope.";
    if (step === "rounds") return "Got all day?";
    return watch("playerName") ? "If you say so." : "Who are you?";
  };

  return (
    <TickStage
      line={describeMood()}
      isUpset={Boolean(errors.playerName)}
      cardBack={cardBack}
    >
      <StageWindow asChild>
        <form onSubmit={submitStep} noValidate>
          {step === "name" ? (
            <NameStep
              error={errors.playerName?.message}
              {...register("playerName")}
            />
          ) : (
            <>
              <h1 id="rounds-label" className="text-gold">
                How many rounds?
              </h1>
              <Controller
                name="rounds"
                control={control}
                render={({ field: { value, onChange } }) => (
                  <RoundsPicker value={value} onChange={onChange} />
                )}
              />
              <TimerToggle {...register("hasTimer")} />
            </>
          )}

          <footer className="grid grid-cols-[1fr_1.6fr] gap-3">
            {step === "name" ? (
              <>
                <Button asChild>
                  <Link href="/">Back</Link>
                </Button>
                <Button
                  key="next"
                  type="submit"
                  variant="main"
                  data-testid="next-step-button"
                >
                  Next
                </Button>
              </>
            ) : (
              <>
                <Button onClick={() => setStep("name")}>Back</Button>
                <Button
                  key="create"
                  type="submit"
                  variant="main"
                  data-testid="create-game-button"
                  disabled={isPending}
                >
                  {isPending ? "Creating..." : "Create"}
                </Button>
              </>
            )}
          </footer>
        </form>
      </StageWindow>
      {step === "name" && (
        <CardBackPicker cardBack={cardBack} onTurn={turnCardBack} />
      )}
    </TickStage>
  );
};
