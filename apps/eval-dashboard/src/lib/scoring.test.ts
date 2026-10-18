import { describe, expect, it } from "vitest";
import { normalizeAnswer, scoreContains, scoreDeterministic, scoreExact, scoreRegex, scoreRubric } from "./scoring";

describe("scoreExact", () => {
  it("ignores case, whitespace, quotes and a trailing period by default", () => {
    expect(scoreExact('  "Paris."  ', "paris").passed).toBe(true);
    expect(normalizeAnswer("`391`")).toBe("391");
  });
  it("respects caseSensitive", () => {
    expect(scoreExact("paris", "Paris", true).passed).toBe(false);
  });
  it("fails on extra words", () => {
    expect(scoreExact("The answer is Paris", "Paris")).toMatchObject({ passed: false, score: 0 });
  });
});

describe("scoreContains", () => {
  it("gives partial credit and lists what is missing", () => {
    const r = scoreContains("Mercury is first", ["Mercury", "Venus"]);
    expect(r).toMatchObject({ passed: false, score: 0.5 });
    expect(r.detail).toContain("Venus");
  });
  it("supports any-mode", () => {
    expect(scoreContains("Venus", ["Mercury", "Venus"], "any").passed).toBe(true);
  });
});

describe("scoreRegex", () => {
  it("matches and reports invalid patterns safely", () => {
    expect(scoreRegex("34 EUR", "^34(\\.0+)?\\s*(EUR)?$").passed).toBe(true);
    expect(scoreRegex("x", "(")).toMatchObject({ passed: false, detail: "Invalid regex in suite" });
  });
});

describe("scoreRubric", () => {
  const criteria = [
    { description: "retrieval", keywords: ["retriev"] },
    { description: "grounding", keywords: ["ground", "source"] },
    { description: "benefit", keywords: ["accura"] },
  ];
  it("scores the fraction of criteria met against a threshold", () => {
    expect(scoreRubric("It retrieves sources first.", criteria, 0.66)).toMatchObject({ passed: true, score: 2 / 3 });
    expect(scoreRubric("It retrieves things.", criteria, 0.66).passed).toBe(false);
  });
});

describe("scoreDeterministic", () => {
  it("dispatches by scorer type", () => {
    expect(scoreDeterministic("391", { type: "exact", expected: "391", caseSensitive: false }).passed).toBe(true);
  });
});
