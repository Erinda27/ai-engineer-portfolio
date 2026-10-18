import type { InferUITools, UIMessage } from "ai";
import type { AgentTools } from "@/server/tools";

export interface RunInfo {
  maxSteps: number;
  mode: "live" | "demo";
}
export interface Notice {
  level: "info" | "warning";
  message: string;
}

export type AgentUIMessage = UIMessage<never, { run: RunInfo; notice: Notice }, InferUITools<AgentTools>>;

export const MAX_QUESTION_CHARS = 1_000;
