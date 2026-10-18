import { generateText, isStepCount, streamText, tool } from "ai";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { chunkText, createDemoModel } from "./demo-model";

describe("createDemoModel", () => {
  it("streams text deterministically", async () => {
    const model = createDemoModel(({ lastUserText }) => ({ text: `Echo: ${lastUserText}` }), { chunkDelayMs: 0 });
    const result = streamText({ model, prompt: "hello there" });
    let text = "";
    for await (const delta of result.textStream) text += delta;
    expect(text).toBe("Echo: hello there");
    expect((await result.usage).outputTokens).toBeGreaterThan(0);
  });

  it("drives a tool loop and sees tool results", async () => {
    const model = createDemoModel(
      ({ toolResults }) =>
        toolResults.length === 0
          ? { toolCalls: [{ toolName: "add", input: { a: 2, b: 3 } }] }
          : { text: `Result is ${JSON.stringify(toolResults[0]!.output)}` },
      { chunkDelayMs: 0 },
    );
    const result = await generateText({
      model,
      prompt: "add 2 and 3",
      stopWhen: isStepCount(3),
      tools: {
        add: tool({
          inputSchema: z.object({ a: z.number(), b: z.number() }),
          execute: async ({ a, b }) => a + b,
        }),
      },
    });
    expect(result.text).toBe("Result is 5");
    expect(result.steps).toHaveLength(2);
  });

  it("chunks text without losing characters", () => {
    const text = "Hello,  world!\nNew line.";
    expect(chunkText(text).join("")).toBe(text);
  });
});
