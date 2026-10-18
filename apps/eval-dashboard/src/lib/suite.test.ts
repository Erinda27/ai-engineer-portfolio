import { describe, expect, it } from "vitest";
import { SAMPLE_SUITE } from "./sample-suite";
import { suiteSchema } from "./suite";

describe("suite schema", () => {
  it("accepts the sample suite and covers every scorer type", () => {
    expect(suiteSchema.safeParse(SAMPLE_SUITE).success).toBe(true);
    expect(new Set(SAMPLE_SUITE.cases.map((c) => c.scorer.type))).toEqual(
      new Set(["exact", "contains", "regex", "rubric", "judge"]),
    );
  });
  it("rejects duplicate case ids and bad scorers", () => {
    const dup = { ...SAMPLE_SUITE, cases: [SAMPLE_SUITE.cases[0], SAMPLE_SUITE.cases[0]] };
    expect(suiteSchema.safeParse(dup).success).toBe(false);
    const bad = { ...SAMPLE_SUITE, cases: [{ id: "x", prompt: "p", scorer: { type: "vibes" } }] };
    expect(suiteSchema.safeParse(bad).success).toBe(false);
  });
});
