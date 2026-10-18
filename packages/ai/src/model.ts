import { createAnthropic } from "@ai-sdk/anthropic";
import type { LanguageModel } from "ai";
import { getAIConfig, type AIConfig } from "./config";
import { createDemoModel, type DemoModelOptions, type DemoResponder } from "./demo-model";

export interface ResolvedModel {
  model: LanguageModel;
  config: AIConfig;
}

/**
 * Resolve the language model for a request: Claude when a valid key is set,
 * otherwise the app-specific deterministic demo model.
 *
 * @param demo responder used in demo mode; each app supplies one that knows its domain.
 */
export function resolveModel(
  demo: DemoResponder,
  opts: DemoModelOptions & { env?: Record<string, string | undefined> } = {},
): ResolvedModel {
  const config = getAIConfig(opts.env);
  if (config.mode === "demo") {
    return { config, model: createDemoModel(demo, opts) };
  }
  // Explicit apiKey: keeps the key lookup in one audited place.
  const anthropic = createAnthropic({ apiKey: (opts.env ?? process.env).ANTHROPIC_API_KEY });
  return { config, model: anthropic(config.modelId) };
}
