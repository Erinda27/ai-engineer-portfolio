import { UNTRUSTED_CONTENT_POLICY, wrapUntrusted } from "@portfolio/ai";
import { generateValidatedJson, type ValidatedJsonResult } from "@portfolio/ai/server";
import type { LanguageModel } from "ai";
import { SCHEMAS, type SchemaId } from "@/lib/schemas";

export const MAX_ATTEMPTS = 3;

/** Run schema-guided extraction with validation-feedback retries. */
export function extract(
  model: LanguageModel,
  schemaId: SchemaId,
  text: string,
  abortSignal?: AbortSignal,
): Promise<ValidatedJsonResult<unknown>> {
  const { label, schema } = SCHEMAS[schemaId];
  return generateValidatedJson({
    model,
    schema,
    maxAttempts: MAX_ATTEMPTS,
    abortSignal,
    instructions: [
      `You extract structured data from a ${label.toLowerCase()}. Schema id: ${schemaId}.`,
      "Use null for fields that are absent; never invent values. Normalise dates to ISO 8601 and amounts to plain numbers.",
      UNTRUSTED_CONTENT_POLICY,
    ].join("\n"),
    prompt: wrapUntrusted("user-input", text),
  });
}
