import type { ToolCallView, ToolName } from "@/components/tool-call-card";
import type { AgentUIMessage } from "./types";

export type TraceItem =
  { kind: "thought"; text: string; step: number } | { kind: "tool"; call: ToolCallView; step: number; id: string };

/**
 * Flatten an assistant message's parts into an ordered trace. `step-start`
 * parts mark model turns, so each item carries the step it belongs to. The
 * final text (after the last tool call) is returned separately as the answer.
 */
export function buildTrace(message: AgentUIMessage): { items: TraceItem[]; answer: string; steps: number } {
  const items: TraceItem[] = [];
  let step = 0;
  for (const part of message.parts) {
    if (part.type === "step-start") step++;
    else if (part.type === "text" && part.text.trim())
      items.push({ kind: "thought", text: part.text, step: Math.max(step, 1) });
    else if (part.type.startsWith("tool-")) {
      const p = part as unknown as {
        toolCallId: string;
        state: string;
        input?: unknown;
        output?: unknown;
        errorText?: string;
      };
      items.push({
        kind: "tool",
        id: p.toolCallId,
        step: Math.max(step, 1),
        call: {
          toolName: part.type.slice(5) as ToolName,
          state: p.state,
          input: p.input,
          output: p.output,
          errorText: p.errorText,
        },
      });
    }
  }
  // The answer is the text after the last tool call.
  const lastTool = items.findLastIndex((i) => i.kind === "tool");
  const answerItems = items.slice(lastTool + 1).filter((i) => i.kind === "thought");
  const answer = answerItems.map((i) => (i.kind === "thought" ? i.text : "")).join("\n");
  return { items: lastTool === -1 ? [] : items.slice(0, lastTool + 1), answer, steps: step };
}
