"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Controller } from "react-hook-form";
import { Button } from "@/components/atoms/Button";
import { saveName } from "@/lib/player-profile";
import { playSound } from "@/lib/sound/play-sound";
import type { JoinGameSchemaProps } from "@/schemas/joinGame/schema";
import { formatGameCode, GAME_CODE_LENGTH } from "@/utils/format-game-code";
import { CardBackPicker } from "../../../../_src/components/CardBackPicker";
import { FieldError } from "../../../../_src/components/FieldError";
import { NameStep } from "../../../../_src/components/NameStep";
import { StageWindow } from "../../../../_src/components/StageWindow";
import { TickStage } from "../../../../_src/components/TickStage";
import { useCardBack } from "../../../../_src/hooks/useCardBack";
import { useSavedName } from "../../../../_src/hooks/useSavedName";
import { CodeInput } from "../CodeInput";
import { useJoinGameMutation } from "./hooks/useJoinGameMutation";
import { useJoinGameValidation } from "./hooks/useJoinGameValidation";

type DescribeCodeParams = { code: string; hasUnusedCharacter: boolean };

const describeCode = ({ code, hasUnusedCharacter }: DescribeCodeParams) => {
  if (hasUnusedCharacter) return "No I, O, 0 or 1.";
  if (!code) return "Ask your friend.";
  if (code.length < GAME_CODE_LENGTH)
    return `${GAME_CODE_LENGTH - code.length} to go.`;
  return "Go on, then.";
};

type JoinFormProps = {
  code?: string;
};

export const JoinForm = ({ code = "" }: JoinFormProps) => {
  const [step, setStep] = useState<"name" | "code">("name");
  const [hasUnusedCharacter, setHasUnusedCharacter] = useState(false);
  const { cardBack, turnCardBack } = useCardBack();
  const {
    register,
    handleSubmit,
    control,
    trigger,
    getValues,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useJoinGameValidation({
    defaultValues: { playerName: "", gameId: formatGameCode({ text: code }) },
  });
  const { mutate: joinGame, isPending } = useJoinGameMutation();
  useSavedName({ fillName: (name) => setValue("playerName", name) });

  const goToCode = async () => {
    if (!(await trigger("playerName", { shouldFocus: true })))
      return playSound({ name: "error" });

    saveName({ name: getValues("playerName") });
    setStep("code");
  };

  const submitCode = (values: JoinGameSchemaProps) =>
    joinGame(
      { ...values, cardBack: cardBack.id },
      {
        onError: ({ message }) => {
          playSound({ name: "error" });
          setError("gameId", { message }, { shouldFocus: true });
        },
      },
    );

  const submitStep = (event: FormEvent) => {
    event.preventDefault();
    if (step === "name") return goToCode();

    return handleSubmit(submitCode, () => playSound({ name: "error" }))();
  };

  const isUpset = Boolean(step === "name" ? errors.playerName : errors.gameId);

  const describeMood = () => {
    if (isUpset) return "Nope.";
    if (step === "code")
      return describeCode({ code: watch("gameId"), hasUnusedCharacter });
    return watch("playerName") ? "If you say so." : "Who are you?";
  };

  return (
    <TickStage line={describeMood()} isUpset={isUpset} cardBack={cardBack}>
      <StageWindow asChild>
        <form onSubmit={submitStep} noValidate>
          {step === "name" ? (
            <NameStep
              error={errors.playerName?.message}
              {...register("playerName")}
            />
          ) : (
            <>
              <h1 id="code-label" className="text-gold">
                Enter game code
              </h1>
              <p id="code-hint" className="sr-only">
                6 characters. Codes never use I, O, 0 or 1.
              </p>
              <Controller
                name="gameId"
                control={control}
                render={({ field: { onChange, ...field } }) => (
                  <CodeInput
                    data-testid="game-code-input"
                    aria-labelledby="code-label"
                    aria-describedby="code-hint code-error"
                    aria-invalid={Boolean(errors.gameId)}
                    autoFocus
                    onChange={({ target }) => {
                      setHasUnusedCharacter(/[IO01]/i.test(target.value));
                      onChange(formatGameCode({ text: target.value }));
                    }}
                    {...field}
                  />
                )}
              />
              <FieldError id="code-error">{errors.gameId?.message}</FieldError>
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
                  key="join"
                  type="submit"
                  variant="main"
                  data-testid="join-game-button"
                  disabled={isPending}
                >
                  {isPending ? "Joining..." : "Join"}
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
