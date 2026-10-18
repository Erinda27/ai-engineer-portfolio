import type { EvalCase } from "./suite";
import type { CaseResult } from "./types";

export type RunCaseFn = (testCase: EvalCase, signal: AbortSignal) => Promise<CaseResult>;

/**
 * Run cases with bounded concurrency from the browser. Each case is its own
 * API call, so a 50-case suite never hits a serverless timeout, and progress
 * streams into the UI as results land.
 */
export async function runSuite(
  cases: EvalCase[],
  runOne: RunCaseFn,
  {
    concurrency = 2,
    signal,
    onResult,
  }: { concurrency?: number; signal: AbortSignal; onResult: (r: CaseResult, index: number) => void },
): Promise<CaseResult[]> {
  const results: CaseResult[] = new Array(cases.length);
  let next = 0;
  async function worker() {
    while (next < cases.length && !signal.aborted) {
      const index = next++;
      const testCase = cases[index]!;
      let result: CaseResult;
      try {
        result = await runOne(testCase, signal);
      } catch (e) {
        if (signal.aborted) return;
        result = {
          caseId: testCase.id,
          scorer: testCase.scorer.type,
          output: "",
          score: 0,
          passed: false,
          detail: "Request failed",
          latencyMs: 0,
          inputTokens: 0,
          outputTokens: 0,
          costUsd: 0,
          error: e instanceof Error ? e.message : "Request failed",
        };
      }
      results[index] = result;
      onResult(result, index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, cases.length) }, worker));
  return results.filter(Boolean);
}
