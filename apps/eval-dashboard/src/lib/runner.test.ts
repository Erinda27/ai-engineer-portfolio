import { describe, expect, it, vi } from "vitest";
import { runSuite } from "./runner";
import type { EvalCase } from "./suite";
import type { CaseResult } from "./types";

const cases: EvalCase[] = ["a", "b", "c", "d"].map((id) => ({
  id,
  prompt: id,
  scorer: { type: "exact", expected: id, caseSensitive: false },
  tags: [],
}));
const ok = (c: EvalCase): CaseResult => ({
  caseId: c.id,
  scorer: "exact",
  output: c.id,
  score: 1,
  passed: true,
  detail: "",
  latencyMs: 1,
  inputTokens: 1,
  outputTokens: 1,
  costUsd: 0,
});

describe("runSuite", () => {
  it("runs every case with bounded concurrency", async () => {
    let active = 0;
    let peak = 0;
    const runOne = vi.fn(async (c: EvalCase) => {
      peak = Math.max(peak, ++active);
      await new Promise((r) => setTimeout(r, 5));
      active--;
      return ok(c);
    });
    const onResult = vi.fn();
    const results = await runSuite(cases, runOne, { concurrency: 2, signal: new AbortController().signal, onResult });
    expect(results).toHaveLength(4);
    expect(peak).toBe(2);
    expect(onResult).toHaveBeenCalledTimes(4);
  });

  it("turns request failures into failed results without stopping the run", async () => {
    const runOne = vi.fn(async (c: EvalCase) => {
      if (c.id === "b") throw new Error("Too many requests.");
      return ok(c);
    });
    const results = await runSuite(cases, runOne, { signal: new AbortController().signal, onResult: () => {} });
    expect(results.find((r) => r.caseId === "b")).toMatchObject({ passed: false, error: "Too many requests." });
    expect(results.filter((r) => r.passed)).toHaveLength(3);
  });

  it("stops scheduling new cases after abort", async () => {
    const controller = new AbortController();
    const runOne = vi.fn(async (c: EvalCase) => {
      controller.abort();
      return ok(c);
    });
    const results = await runSuite(cases, runOne, { concurrency: 1, signal: controller.signal, onResult: () => {} });
    expect(runOne).toHaveBeenCalledTimes(1);
    expect(results).toHaveLength(1);
  });
});
