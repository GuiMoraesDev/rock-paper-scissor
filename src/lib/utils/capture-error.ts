import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ApiError } from "@/lib/utils/errors";

type CaptureApiErrorParams = {
  error: unknown;
  context?: Record<string, unknown>;
};

export const captureApiError = ({
  error,
  context,
}: CaptureApiErrorParams): void => {
  Sentry.captureException(error, context ? { extra: context } : undefined);
};

type HandleApiErrorParams = {
  error: unknown;
  fallback: string;
  context?: Record<string, unknown>;
};

export const handleApiError = ({
  error,
  fallback,
  context,
}: HandleApiErrorParams): NextResponse => {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  console.error(fallback, error);
  captureApiError({ error, context });
  return NextResponse.json({ error: fallback }, { status: 500 });
};
