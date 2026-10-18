/** Extract the friendly message from our `{ error: { message } }` JSON, or fall back to the raw text. */
export function readableError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed.error?.message) return parsed.error.message;
  } catch {
    // not JSON
  }
  return raw || "Something went wrong. Please try again.";
}
