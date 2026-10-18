import { AppError } from "./errors";
import type { RateLimiter } from "./rate-limit";

/**
 * Best-effort client IP. On Vercel `x-forwarded-for` is set by the platform;
 * the first entry is the client. Falls back to a shared bucket.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return headers.get("x-real-ip")?.trim() || "anonymous";
}

/** Throw a 429 AppError when the caller is over the limit. Returns headers to attach. */
export function enforceRateLimit(req: Request, limiter: RateLimiter): Record<string, string> {
  const result = limiter.check(getClientIp(req.headers));
  const headers = {
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
  if (!result.ok) {
    const retryAfter = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
    throw Object.assign(new AppError("rate_limited", `Too many requests. Try again in ${retryAfter}s.`, 429), {
      headers: { ...headers, "Retry-After": String(retryAfter) },
    });
  }
  return headers;
}

/**
 * Read a JSON body with a hard byte cap. Content-Length can be absent or lie,
 * so we count bytes while streaming rather than trusting the header.
 */
export async function readJsonBody(req: Request, maxBytes: number): Promise<unknown> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes)
    throw new AppError("payload_too_large", `Request body exceeds ${formatBytes(maxBytes)}.`, 413);
  if (!req.body) throw new AppError("bad_request", "Request body is empty.", 400);

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new AppError("payload_too_large", `Request body exceeds ${formatBytes(maxBytes)}.`, 413);
    }
    chunks.push(value);
  }
  const text = new TextDecoder().decode(concat(chunks, total));
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError("bad_request", "Request body must be valid JSON.", 400);
  }
}

function concat(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

/** Extract headers attached by `enforceRateLimit` to a thrown error, if any. */
export function headersFromError(error: unknown): Record<string, string> | undefined {
  if (typeof error === "object" && error && "headers" in error) {
    return (error as { headers: Record<string, string> }).headers;
  }
  return undefined;
}
