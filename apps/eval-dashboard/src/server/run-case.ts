import { estimateCostUsd } from "@portfolio/ai";
import { generateText, type LanguageModel } from "ai";
import { scoreDeterministic, type ScoreResult } from "@/lib/scoring";
import type { EvalCase } from "@/lib/suite";
import type { CaseResult } from "@/lib/types";
import { judge } from "./judge";

/**
 * Execute one test case: call the model, time it, score it. Errors become a
 * failed result (not an exception) so one bad case never aborts a run.
 */
export async function runCase(opts: {
  model: LanguageModel;
  judgeModel: LanguageModel;
  pricingModelId: string;
  testCase: EvalCase;
  timeoutMs?: number;
  now?: () => number;
}): Promise<CaseResult> {
  const {
    model,
    judgeModel,
    pricingModelId,
    testCase,
    timeoutMs = 30_000,
    now = performance.now.bind(performance),
  } = opts;
  const base = { caseId: testCase.id, scorer: testCase.scorer.type };
  const started = now();
  try {
    const res = await generateText({
      model,
      instructions: testCase.system,
      prompt: testCase.prompt,
      maxOutputTokens: 1_000,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(timeoutMs),
    });
    const latencyMs = Math.round(now() - started);
    let inputTokens = res.usage.inputTokens ?? 0;
    let outputTokens = res.usage.outputTokens ?? 0;

    let scored: ScoreResult;
    if (testCase.scorer.type === "judge") {
      const verdict = await judge({
        model: judgeModel,
        task: testCase.prompt,
        output: res.text,
        rubric: testCase.scorer.rubric,
        passThreshold: testCase.scorer.passThreshold,
      });
      // Judge tokens are real spend, so they count toward the case's cost.
      inputTokens += verdict.usage.inputTokens;
      outputTokens += verdict.usage.outputTokens;
      scored = verdict;
    } else {
      scored = scoreDeterministic(res.text, testCase.scorer);
    }
    return {
      ...base,
      output: res.text,
      score: scored.score,
      passed: scored.passed,
      detail: scored.detail,
      latencyMs,
      inputTokens,
      outputTokens,
      costUsd: estimateCostUsd(pricingModelId, { inputTokens, outputTokens }),
    };
  } catch (error) {
    return {
      ...base,
      output: "",
      score: 0,
      passed: false,
      detail: "Model call failed",
      latencyMs: Math.round(now() - started),
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
      error: error instanceof Error && error.name === "TimeoutError" ? "Timed out" : "Model call failed",
    };
  }
}
