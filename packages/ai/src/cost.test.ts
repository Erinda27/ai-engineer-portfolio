import { describe, expect, it } from "vitest";
import { estimateCostUsd, formatUsd } from "./cost";

describe("cost", () => {
  it("estimates from per-MTok pricing", () => {
    expect(estimateCostUsd("claude-opus-5-5", { inputTokens: 1_000_000, outputTokens: 1_000_000 })).toBe(24);
  });
  it("returns null for unknown models", () => {
    expect(estimateCostUsd("mystery", { inputTokens: 1, outputTokens: 1 })).toBeNull();
    expect(formatUsd(null)).toBe("n/a");
  });
  it("formats tiny amounts", () => {
    expect(formatUsd(0.000123)).toBe("$0.00012");
  });
});
