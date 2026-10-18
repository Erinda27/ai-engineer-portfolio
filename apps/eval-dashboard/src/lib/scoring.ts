import type { Scorer } from "./suite";

export interface ScoreResult {
  /** 0..1 */
  score: number;
  passed: boolean;
  detail: string;
}

/** Trim surrounding whitespace, quotes and a trailing period: models often add them to one-word answers. */
export function normalizeAnswer(s: string, caseSensitive = false): string {
  const t = s
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/\.$/, "")
    .trim();
  return caseSensitive ? t : t.toLowerCase();
}

export function scoreExact(output: string, expected: string, caseSensitive = false): ScoreResult {
  const passed = normalizeAnswer(output, caseSensitive) === normalizeAnswer(expected, caseSensitive);
  return { score: passed ? 1 : 0, passed, detail: passed ? "Exact match" : `Expected "${expected}"` };
}

export function scoreContains(output: string, expected: string[], mode: "all" | "any" = "all"): ScoreResult {
  const lower = output.toLowerCase();
  const hits = expected.filter((e) => lower.includes(e.toLowerCase()));
  const score = hits.length / expected.length;
  const passed = mode === "all" ? hits.length === expected.length : hits.length > 0;
  const missing = expected.filter((e) => !hits.includes(e));
  return { score, passed, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All expected terms present" };
}

/**
 * Regex scorer. Patterns come from user-editable suites, so length is capped
 * by the schema and matching runs on a bounded input to limit ReDoS impact.
 */
export function scoreRegex(output: string, pattern: string, flags = "i"): ScoreResult {
  let re: RegExp;
  try {
    re = new RegExp(pattern, flags);
  } catch {
    return { score: 0, passed: false, detail: "Invalid regex in suite" };
  }
  const passed = re.test(output.slice(0, 5_000).trim());
  return { score: passed ? 1 : 0, passed, detail: passed ? "Pattern matched" : `Did not match /${pattern}/` };
}

export function scoreRubric(
  output: string,
  criteria: Array<{ description: string; keywords: string[] }>,
  passThreshold: number,
): ScoreResult {
  const lower = output.toLowerCase();
  const met = criteria.filter((c) => c.keywords.some((k) => lower.includes(k.toLowerCase())));
  const score = met.length / criteria.length;
  const unmet = criteria.filter((c) => !met.includes(c)).map((c) => c.description);
  return {
    score,
    passed: score >= passThreshold,
    detail: `${met.length}/${criteria.length} criteria met${unmet.length ? `. Unmet: ${unmet.join("; ")}` : ""}`,
  };
}

/** Deterministic scorers. `judge` is async (needs a model) and lives in server/judge.ts. */
export function scoreDeterministic(output: string, scorer: Exclude<Scorer, { type: "judge" }>): ScoreResult {
  switch (scorer.type) {
    case "exact":
      return scoreExact(output, scorer.expected, scorer.caseSensitive);
    case "contains":
      return scoreContains(output, scorer.expected, scorer.mode);
    case "regex":
      return scoreRegex(output, scorer.pattern, scorer.flags);
    case "rubric":
      return scoreRubric(output, scorer.criteria, scorer.passThreshold);
  }
}
