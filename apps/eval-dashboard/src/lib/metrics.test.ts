import { describe, expect, it } from "vitest";
import { passRateByScorer, percentile, runTrend, summarize } from "./metrics";
import type { CaseResult, EvalRun } from "./types";

const r = (over: Partial<CaseResult>): CaseResult => ({
  caseId: "c",
  scorer: "exact",
  output: "",
  score: 1,
  passed: true,
  detail: "",
  latencyMs: 100,
  inputTokens: 10,
  outputTokens: 5,
  costUsd: 0.001,
  ...over,
});

describe("metrics", () => {
  it("computes percentiles with nearest rank", () => {
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95)).toBe(10);
    expect(percentile([5], 95)).toBe(5);
    expect(percentile([], 95)).toBe(0);
  });

  it("summarizes a run, excluding errored cases from latency", () => {
    const s = summarize([
      r({ latencyMs: 100 }),
      r({ latencyMs: 300, passed: false }),
      r({ latencyMs: 0, passed: false, error: "Timed out", costUsd: 0 }),
    ]);
    expect(s).toMatchObject({ total: 3, passed: 1, errors: 1, avgLatencyMs: 200, totalTokens: 45 });
    expect(s.passRate).toBeCloseTo(1 / 3);
    expect(s.costUsd).toBeCloseTo(0.002);
  });

  it("groups pass rate by scorer", () => {
    expect(
      passRateByScorer([r({ scorer: "exact" }), r({ scorer: "exact", passed: false }), r({ scorer: "judge" })]),
    ).toEqual([
      { scorer: "exact", passRate: 0.5, count: 2 },
      { scorer: "judge", passRate: 1, count: 1 },
    ]);
  });

  it("builds a trend from finished runs only, oldest first", () => {
    const run = (id: string, startedAt: string, finished: boolean): EvalRun => ({
      id,
      suiteId: "s",
      suiteName: "S",
      model: "m",
      mode: "demo",
      startedAt,
      finishedAt: finished ? startedAt : undefined,
      results: [r({})],
    });
    const trend = runTrend([run("b", "2026-02-01", true), run("a", "2026-01-01", true), run("c", "2026-03-01", false)]);
    expect(trend.map((t) => t.label)).toEqual(["#1", "#2"]);
  });
});
