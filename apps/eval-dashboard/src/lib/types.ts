import type { ScorerType } from "./suite";

export interface CaseResult {
  caseId: string;
  scorer: ScorerType;
  output: string;
  score: number;
  passed: boolean;
  detail: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number | null;
  error?: string;
}

export interface EvalRun {
  id: string;
  suiteId: string;
  suiteName: string;
  model: string;
  mode: "live" | "demo";
  startedAt: string;
  finishedAt?: string;
  results: CaseResult[];
}

export interface RunSummary {
  total: number;
  passed: number;
  passRate: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  totalTokens: number;
  costUsd: number;
  errors: number;
}
