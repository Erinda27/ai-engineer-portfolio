import { describe, expect, it } from "vitest";
import { buildTrace } from "./trace";
import type { AgentUIMessage } from "./types";

describe("buildTrace", () => {
  it("orders thoughts and tool calls by step and separates the final answer", () => {
    const message = {
      id: "a",
      role: "assistant",
      parts: [
        { type: "step-start" },
        { type: "text", text: "Searching." },
        {
          type: "tool-search_web",
          toolCallId: "t1",
          state: "output-available",
          input: { query: "x" },
          output: { results: [] },
        },
        { type: "step-start" },
        {
          type: "tool-fetch_url",
          toolCallId: "t2",
          state: "output-error",
          input: { url: "http://x" },
          errorText: "Blocked",
        },
        { type: "step-start" },
        { type: "text", text: "Final answer." },
      ],
    } as unknown as AgentUIMessage;
    const { items, answer, steps } = buildTrace(message);
    expect(steps).toBe(3);
    expect(answer).toBe("Final answer.");
    expect(
      items.map((i) => (i.kind === "tool" ? `${i.step}:${i.call.toolName}:${i.call.state}` : `${i.step}:thought`)),
    ).toEqual(["1:thought", "1:search_web:output-available", "2:fetch_url:output-error"]);
  });

  it("treats a tool-free reply as just an answer", () => {
    const message = {
      id: "a",
      role: "assistant",
      parts: [{ type: "step-start" }, { type: "text", text: "Hi" }],
    } as unknown as AgentUIMessage;
    expect(buildTrace(message)).toMatchObject({ items: [], answer: "Hi" });
  });
});
