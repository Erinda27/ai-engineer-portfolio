import { APICallError, LoadAPIKeyError, RetryError } from "ai";
import { TimeoutError } from "./retry";

/** Stable error codes the UI can switch on. */
export type ApiErrorCode =
  | "bad_request"
  | "payload_too_large"
  | "unsupported_media_type"
  | "rate_limited"
  | "invalid_api_key"
  | "upstream_rate_limited"
  | "upstream_overloaded"
  | "timeout"
  | "invalid_output"
  | "internal";

export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string };
}

export class AppError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * Map any thrown value to a user-safe error. Raw provider messages are never
 * forwarded verbatim: they can echo request content.
 */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (RetryError.isInstance(error)) return toAppError(error.lastError);
  if (error instanceof TimeoutError || (error instanceof Error && error.name === "AbortError")) {
    return new AppError("timeout", "The model took too long to respond. Please try again with a shorter input.", 504);
  }
  if (LoadAPIKeyError.isInstance(error)) {
    return new AppError("invalid_api_key", "The server's API key is missing. The app will run in demo mode.", 500);
  }
  if (APICallError.isInstance(error)) {
    const status = error.statusCode ?? 500;
    if (status === 401 || status === 403) {
      return new AppError(
        "invalid_api_key",
        "The configured Anthropic API key was rejected. Check ANTHROPIC_API_KEY or unset it to use demo mode.",
        502,
      );
    }
    if (status === 429)
      return new AppError(
        "upstream_rate_limited",
        "The model provider is rate limiting requests. Please wait a moment and retry.",
        503,
      );
    if (status === 529 || status >= 500)
      return new AppError(
        "upstream_overloaded",
        "The model provider is temporarily unavailable. Please retry shortly.",
        503,
      );
    if (status === 400)
      return new AppError("bad_request", "The model rejected the request. Try a shorter or simpler input.", 400);
  }
  return new AppError("internal", "Something went wrong. Please try again.", 500);
}

/** JSON error response with a consistent body shape. */
export function errorResponse(error: unknown, headers?: HeadersInit): Response {
  const appError = toAppError(error);
  if (appError.code === "internal") {
    // Log the class only — never the message, which may include user content.
    console.error(`[api] internal error: ${error instanceof Error ? error.name : typeof error}`);
  }
  const body: ApiErrorBody = { error: { code: appError.code, message: appError.message } };
  return Response.json(body, { status: appError.status, headers });
}

/** True when a retry might succeed (rate limits, overload, timeouts). */
export function isRetryable(error: unknown): boolean {
  const code = toAppError(error).code;
  return code === "upstream_rate_limited" || code === "upstream_overloaded" || code === "timeout";
}
