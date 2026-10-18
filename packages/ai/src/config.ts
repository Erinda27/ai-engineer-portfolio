/**
 * Runtime AI configuration resolved from environment variables.
 *
 * Every app reads its model + key through here so that swapping the model or
 * falling back to demo mode is a config change, never a code change.
 */

/** Default model. Override with `AI_MODEL` (e.g. `claude-haiku-5-5` for a cheaper public demo). */
export const DEFAULT_MODEL_ID = "claude-opus-5-5";

export type AIMode = "live" | "demo";

export interface AIConfig {
  mode: AIMode;
  modelId: string;
  /** Human-readable reason, safe to show in the UI (never contains the key). */
  reason: string;
}

type Env = Record<string, string | undefined>;

/**
 * Anthropic keys start with `sk-ant-`. We only sanity-check the shape so a
 * placeholder like "your-key-here" drops into demo mode instead of producing
 * a confusing 401 on the first request.
 */
export function looksLikeAnthropicKey(key: string | undefined): key is string {
  return typeof key === "string" && /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key.trim());
}

/**
 * Decide whether to call the real model or the deterministic demo model.
 * @param env defaults to `process.env`; injectable for tests.
 */
export function getAIConfig(env: Env = process.env): AIConfig {
  const modelId = env.AI_MODEL?.trim() || DEFAULT_MODEL_ID;

  if (env.AI_DEMO_MODE === "true") {
    return { mode: "demo", modelId, reason: "Demo mode is forced on (AI_DEMO_MODE=true)." };
  }
  if (!env.ANTHROPIC_API_KEY) {
    return {
      mode: "demo",
      modelId,
      reason: "No ANTHROPIC_API_KEY is configured, so responses come from a built-in demo model.",
    };
  }
  if (!looksLikeAnthropicKey(env.ANTHROPIC_API_KEY)) {
    return {
      mode: "demo",
      modelId,
      reason: "ANTHROPIC_API_KEY does not look like a valid Anthropic key, so demo mode is used.",
    };
  }
  return { mode: "live", modelId, reason: `Using ${modelId} via the Anthropic API.` };
}
