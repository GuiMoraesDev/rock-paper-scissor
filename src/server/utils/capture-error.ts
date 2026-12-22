import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { captureError, log } from "@/lib/monitoring";
import { ApiError } from "@/server/utils/errors";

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

  log.error({ message: fallback });
  captureError({ error, context });
  return NextResponse.json({ error: fallback }, { status: 500 });
};
