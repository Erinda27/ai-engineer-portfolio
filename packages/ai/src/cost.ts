/**
 * USD per 1M tokens (Anthropic first-party list prices, cached Oct 2026).
 * Used only for *estimates* in the UI; verify against current pricing.
 */
export const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "demo-model": { input: 0, output: 0 },
};

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

/** Estimated cost in USD; unknown models return `null` rather than a wrong number. */
export function estimateCostUsd(modelId: string, usage: TokenUsage): number | null {
  const price = MODEL_PRICING[modelId];
  if (!price) return null;
  return (usage.inputTokens * price.input + usage.outputTokens * price.output) / 1_000_000;
}

/** Format a USD amount with enough precision for sub-cent values. */
export function formatUsd(value: number | null): string {
  if (value === null) return "n/a";
  if (value === 0) return "$0.00";
  if (value < 0.01) return `$${value.toFixed(5)}`;
  return `$${value.toFixed(2)}`;
}
