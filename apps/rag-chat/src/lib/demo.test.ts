import { describe, expect, it } from "vitest";
import type { DemoContext } from "@portfolio/ai/server";
import { ragDemoResponder } from "./demo";
import { formatContext } from "./prompt";

const ctx = (lastUserText: string) => ({ lastUserText, prompt: [], systemText: "", toolResults: [] }) as DemoContext;

describe("ragDemoResponder", () => {
  it("answers extractively with citations", async () => {
    const context = formatContext([
      { id: "1", docName: "Policy", text: "The stipend is 600 EUR. Lunch is free." },
      { id: "2", docName: "Policy", text: "Hotels are capped at 220 EUR in Zurich." },
    ]);
    const turn = await ragDemoResponder(ctx(`Document passages:\n${context}\n\nQuestion: What is the stipend?`));
    expect("text" in turn && turn.text).toContain("600 EUR. [1]");
  });

  it("admits when there is nothing relevant", async () => {
    const turn = await ragDemoResponder(ctx(`Document passages:\n${formatContext([])}\n\nQuestion: anything?`));
    expect("text" in turn && turn.text).toMatch(/couldn't find/i);
  });
});
