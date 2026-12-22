import { NextResponse } from "next/server";
import { ZodError } from "zod";
import type { ApiErrorEnvelope } from "@/types/domain";

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[]>
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function zodErrorToDetails(error: ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    if (!details[key]) {
      details[key] = [];
    }
    details[key].push(issue.message);
  }
  return details;
}

export function jsonOk<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function jsonError(error: unknown): NextResponse<ApiErrorEnvelope> {
  if (error instanceof AppError) {
    return NextResponse.json<ApiErrorEnvelope>(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json<ApiErrorEnvelope>(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "One or more request parameters are invalid.",
          details: zodErrorToDetails(error),
        },
      },
      { status: 400 }
    );
  }

  console.error("[api] Unexpected error:", error);
  return NextResponse.json<ApiErrorEnvelope>(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred.",
      },
    },
    { status: 500 }
  );
}
