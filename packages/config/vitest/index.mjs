// Shared Vitest config factory. Apps call `createVitestConfig()` from their vitest.config.mts.
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

/**
 * Build a Vitest config with sane defaults for this monorepo.
 * @param {{ root: string, environment?: "node" | "jsdom", setupFiles?: string[], alias?: Record<string,string> }} opts
 */
export function createVitestConfig(opts) {
  const root = opts.root.startsWith("file:") ? fileURLToPath(new URL(".", opts.root)) : opts.root;
  return {
    plugins: [react()],
    resolve: { alias: { "@": `${root}/src`, ...(opts.alias ?? {}) } },
    test: {
      root,
      environment: opts.environment ?? "jsdom",
      setupFiles: opts.setupFiles ?? [],
      include: ["src/**/*.test.{ts,tsx}", "tests/unit/**/*.test.{ts,tsx}"],
      exclude: ["**/node_modules/**", "e2e/**"],
      restoreMocks: true,
      // Guard: tests must never reach a real LLM. Each package mocks the model explicitly.
      env: { ANTHROPIC_API_KEY: "", AI_DEMO_MODE: "" },
    },
  };
}
