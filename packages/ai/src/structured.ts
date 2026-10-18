import { generateText, type LanguageModel, type ModelMessage } from "ai";
import { z } from "zod";
import { extractJson } from "./json";

export interface ValidationAttempt {
  attempt: number;
  ok: boolean;
  /** Human-readable problems (JSON parse or schema), empty when ok. */
  errors: string[];
}

export interface ValidatedJsonResult<T> {
  ok: boolean;
  data?: T;
  attempts: ValidationAttempt[];
  usage: { inputTokens: number; outputTokens: number };
  /** Raw text of the last model output, useful for debugging in the UI. */
  lastOutput: string;
}

export interface GenerateValidatedJsonOptions<S extends z.ZodType> {
  model: LanguageModel;
  schema: S;
  instructions: string;
  prompt: string;
  /** Total attempts including the first (default 3). */
  maxAttempts?: number;
  maxOutputTokens?: number;
  abortSignal?: AbortSignal;
}

/** Format Zod issues as short "path: message" lines the model can act on. */
export function formatIssues(error: z.ZodError): string[] {
  return error.issues.slice(0, 20).map((i) => `${i.path.length ? i.path.join(".") : "(root)"}: ${i.message}`);
}

/**
 * Ask the model for JSON matching `schema`, validate it with Zod, and on
 * failure send the exact validation errors back for a corrected answer.
 *
 * Why not rely only on provider-side structured output? Validation-feedback
 * retries also catch semantic rules JSON Schema cannot express (refinements,
 * cross-field checks), and the loop works with any model, including the demo one.
 */
export async function generateValidatedJson<S extends z.ZodType>(
  opts: GenerateValidatedJsonOptions<S>,
): Promise<ValidatedJsonResult<z.infer<S>>> {
  const { model, schema, instructions, prompt, maxAttempts = 3, maxOutputTokens = 2_000, abortSignal } = opts;
  const jsonSchema = JSON.stringify(z.toJSONSchema(schema, { unrepresentable: "any" }));
  const system = `${instructions}\n\nRespond with a single JSON value only (no prose, no code fences) that validates against this JSON Schema:\n${jsonSchema}`;

  const messages: ModelMessage[] = [{ role: "user", content: prompt }];
  const attempts: ValidationAttempt[] = [];
  const usage = { inputTokens: 0, outputTokens: 0 };
  let lastOutput = "";

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const result = await generateText({
      model,
      instructions: system,
      messages,
      maxOutputTokens,
      abortSignal,
      maxRetries: 2,
    });
    usage.inputTokens += result.usage.inputTokens ?? 0;
    usage.outputTokens += result.usage.outputTokens ?? 0;
    lastOutput = result.text;

    const parsed = extractJson(result.text);
    const errors = parsed.ok
      ? (() => {
          const check = schema.safeParse(parsed.value);
          return check.success ? [] : formatIssues(check.error);
        })()
      : [parsed.error];

    attempts.push({ attempt, ok: errors.length === 0, errors });
    if (errors.length === 0 && parsed.ok) {
      return { ok: true, data: schema.parse(parsed.value) as z.infer<S>, attempts, usage, lastOutput };
    }

    messages.push(
      { role: "assistant", content: result.text || "(empty response)" },
      {
        role: "user",
        content: `Your previous answer failed validation:\n${errors.map((e) => `- ${e}`).join("\n")}\nReturn the corrected JSON only.`,
      },
    );
  }
  return { ok: false, attempts, usage, lastOutput };
}
