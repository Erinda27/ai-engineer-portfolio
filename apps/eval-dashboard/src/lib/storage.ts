import { z } from "zod";
import type { EvalRun } from "./types";

/**
 * Runs persist in localStorage: zero infrastructure, survives reloads, and
 * Vercel's filesystem is ephemeral anyway. Export/import covers sharing.
 */
const KEY = "eval-dashboard:runs:v1";
export const MAX_RUNS = 25;

const resultSchema = z.object({
  caseId: z.string(),
  scorer: z.enum(["exact", "contains", "regex", "rubric", "judge"]),
  output: z.string(),
  score: z.number(),
  passed: z.boolean(),
  detail: z.string(),
  latencyMs: z.number(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  costUsd: z.number().nullable(),
  error: z.string().optional(),
});
export const runSchema = z.object({
  id: z.string(),
  suiteId: z.string(),
  suiteName: z.string(),
  model: z.string(),
  mode: z.enum(["live", "demo"]),
  startedAt: z.string(),
  finishedAt: z.string().optional(),
  results: z.array(resultSchema),
});

export interface RunStore {
  load(): EvalRun[];
  save(runs: EvalRun[]): void;
}

export function createRunStore(storage: Pick<Storage, "getItem" | "setItem"> | undefined): RunStore {
  return {
    load() {
      try {
        const raw = storage?.getItem(KEY);
        if (!raw) return [];
        const parsed = z.array(runSchema).safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : [];
      } catch {
        return []; // corrupted or blocked storage: start fresh rather than crash
      }
    },
    save(runs) {
      try {
        storage?.setItem(KEY, JSON.stringify(runs.slice(-MAX_RUNS)));
      } catch {
        // Quota exceeded or storage disabled: runs stay in memory for this session.
      }
    },
  };
}

/** Parse an exported runs file, ignoring entries that don't validate. */
export function parseRunsFile(text: string): EvalRun[] {
  const data: unknown = JSON.parse(text);
  const list = Array.isArray(data) ? data : [data];
  return list.flatMap((r) => {
    const p = runSchema.safeParse(r);
    return p.success ? [p.data] : [];
  });
}
