// @vitest-environment node
import { createDemoModel } from "@portfolio/ai/testing";
import { describe, expect, it } from "vitest";
import { SAMPLE_SUITE } from "@/lib/sample-suite";
import { evalDemoResponder } from "./demo";
import { runCase } from "./run-case";

const demo = createDemoModel(evalDemoResponder, { chunkDelayMs: 0 });
const byId = (id: string) => SAMPLE_SUITE.cases.find((c) => c.id === id)!;

describe("runCase", () => {
  it("scores a correct exact-match answer with latency, tokens and cost", async () => {
    let t = 0;
    const r = await runCase({
      model: demo,
      judgeModel: demo,
      pricingModelId: "claude-opus-5-5",
      testCase: byId("arith-1"),
      now: () => (t += 250),
    });
    expect(r).toMatchObject({ caseId: "arith-1", passed: true, score: 1, latencyMs: 250 });
    expect(r.inputTokens).toBeGreaterThan(0);
    expect(r.costUsd).toBeGreaterThan(0);
  });

  it("marks the deliberately wrong demo answer as failed", async () => {
    const r = await runCase({
      model: demo,
      judgeModel: demo,
      pricingModelId: "claude-opus-5-5",
      testCase: byId("trick-q"),
    });
    expect(r).toMatchObject({ passed: false, output: "2" });
  });

  it("uses the judge for judge-scored cases and counts judge tokens", async () => {
    const plain = await runCase({
      model: demo,
      judgeModel: demo,
      pricingModelId: "claude-haiku-5-5",
      testCase: byId("arith-1"),
    });
    const judged = await runCase({
      model: demo,
      judgeModel: demo,
      pricingModelId: "claude-haiku-5-5",
      testCase: byId("refund-email"),
    });
    expect(judged.detail).toMatch(/^Judge \d\/5/);
    expect(judged.inputTokens).toBeGreaterThan(plain.inputTokens);
  });

  it("returns a failed result instead of throwing when the model errors", async () => {
    const broken = createDemoModel(() => {
      throw new Error("boom");
    });
    const r = await runCase({
      model: broken,
      judgeModel: demo,
      pricingModelId: "claude-opus-5-5",
      testCase: byId("arith-1"),
    });
    expect(r).toMatchObject({ passed: false, error: "Model call failed" });
  });

  it("runs the whole sample suite with realistic mixed results", async () => {
    const results = await Promise.all(
      SAMPLE_SUITE.cases.map((c) =>
        runCase({ model: demo, judgeModel: demo, pricingModelId: "claude-opus-5-5", testCase: c }),
      ),
    );
    const passRate = results.filter((r) => r.passed).length / results.length;
    expect(passRate).toBeGreaterThan(0.6);
    expect(passRate).toBeLessThan(1);
  });
});
