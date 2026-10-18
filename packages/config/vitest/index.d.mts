import type { UserConfig } from "vitest/config";
export function createVitestConfig(opts: {
  root: string;
  environment?: "node" | "jsdom";
  setupFiles?: string[];
  alias?: Record<string, string>;
}): UserConfig;
