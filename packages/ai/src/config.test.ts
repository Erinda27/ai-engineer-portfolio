import { describe, expect, it } from "vitest";
import { DEFAULT_MODEL_ID, getAIConfig, looksLikeAnthropicKey } from "./config";

const validKey = "sk-ant-api03-" + "a".repeat(40);

describe("getAIConfig", () => {
  it("falls back to demo mode without a key", () => {
    expect(getAIConfig({})).toMatchObject({ mode: "demo", modelId: DEFAULT_MODEL_ID });
  });
  it("treats placeholder keys as invalid", () => {
    expect(getAIConfig({ ANTHROPIC_API_KEY: "your-key-here" }).mode).toBe("demo");
  });
  it("uses live mode with a well-formed key and respects AI_MODEL", () => {
    expect(getAIConfig({ ANTHROPIC_API_KEY: validKey, AI_MODEL: "claude-haiku-5-5" })).toMatchObject({
      mode: "live",
      modelId: "claude-haiku-5-5",
    });
  });
  it("AI_DEMO_MODE overrides a valid key", () => {
    expect(getAIConfig({ ANTHROPIC_API_KEY: validKey, AI_DEMO_MODE: "true" }).mode).toBe("demo");
  });
  it("never puts the key in the reason", () => {
    expect(getAIConfig({ ANTHROPIC_API_KEY: validKey }).reason).not.toContain(validKey);
  });
  it("validates key shape", () => {
    expect(looksLikeAnthropicKey(validKey)).toBe(true);
    expect(looksLikeAnthropicKey("sk-ant-short")).toBe(false);
    expect(looksLikeAnthropicKey(undefined)).toBe(false);
  });
});
