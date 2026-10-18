import type { CaseResult, EvalRun, RunSummary } from "./types";

/** Nearest-rank percentile. */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length - 1, Math.max(0, rank - 1))]!;
}

export function summarize(results: CaseResult[]): RunSummary {
  const ok = results.filter((r) => !r.error);
  const latencies = ok.map((r) => r.latencyMs);
  const passed = results.filter((r) => r.passed).length;
  return {
    total: results.length,
    passed,
    passRate: results.length ? passed / results.length : 0,
    avgLatencyMs: latencies.length ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0,
    p95LatencyMs: percentile(latencies, 95),
    totalTokens: results.reduce((s, r) => s + r.inputTokens + r.outputTokens, 0),
    costUsd: results.reduce((s, r) => s + (r.costUsd ?? 0), 0),
    errors: results.length - ok.length,
  };
}

/** Pass rate grouped by scorer type, for the breakdown chart. */
export function passRateByScorer(results: CaseResult[]): Array<{ scorer: string; passRate: number; count: number }> {
  const groups = new Map<string, CaseResult[]>();
  for (const r of results) groups.set(r.scorer, [...(groups.get(r.scorer) ?? []), r]);
  return [...groups.entries()].map(([scorer, rs]) => ({
    scorer,
    passRate: rs.filter((r) => r.passed).length / rs.length,
    count: rs.length,
  }));
}

/** One point per finished run, oldest first, for the trend chart. */
export function runTrend(runs: EvalRun[]) {
  return [...runs]
    .filter((r) => r.finishedAt)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .map((r, i) => {
      const s = summarize(r.results);
      return {
        label: `#${i + 1}`,
        passRate: Math.round(s.passRate * 100),
        costUsd: s.costUsd,
        avgLatencyMs: Math.round(s.avgLatencyMs),
        model: r.model,
      };
    });
}
