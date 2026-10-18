import type {
  LanguageModelV4CallOptions,
  LanguageModelV4Content,
  LanguageModelV4Prompt,
  LanguageModelV4StreamPart,
  LanguageModelV4Usage,
} from "@ai-sdk/provider";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

/** What the demo model should "say" on a given turn. */
export type DemoTurn = { text: string } | { toolCalls: Array<{ toolName: string; input: unknown }>; text?: string };

export interface DemoContext {
  prompt: LanguageModelV4Prompt;
  /** Concatenated system/instructions text. */
  systemText: string;
  /** Text of the most recent user message. */
  lastUserText: string;
  /** Tool results already present in the conversation (oldest first). */
  toolResults: Array<{ toolName: string; output: unknown }>;
}

export type DemoResponder = (ctx: DemoContext) => DemoTurn | Promise<DemoTurn>;

export interface DemoModelOptions {
  /** Delay between streamed chunks; makes demo streaming visible. 0 in tests. */
  chunkDelayMs?: number;
  modelId?: string;
}

/** Rough token estimate (≈4 chars/token) so demo runs still show usage and cost. */
export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

/** Build the context object a responder sees from a raw provider prompt. */
export function toDemoContext(prompt: LanguageModelV4Prompt): DemoContext {
  const systemText = prompt
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n");

  let lastUserText = "";
  const toolResults: DemoContext["toolResults"] = [];
  for (const message of prompt) {
    if (message.role === "user") {
      lastUserText = message.content.map((part) => (part.type === "text" ? part.text : "")).join("");
    }
    if (message.role === "tool" || message.role === "assistant") {
      for (const part of message.content) {
        if (part.type === "tool-result") {
          const out = part.output;
          const value = "value" in out ? out.value : undefined;
          toolResults.push({ toolName: part.toolName, output: value });
        }
      }
    }
  }
  return { prompt, systemText, lastUserText, toolResults };
}

function usageFor(inputText: string, outputText: string): LanguageModelV4Usage {
  const input = estimateTokens(inputText);
  const output = estimateTokens(outputText);
  return {
    inputTokens: { total: input, noCache: input, cacheRead: undefined, cacheWrite: undefined },
    outputTokens: { total: output, text: output, reasoning: undefined },
  };
}

let callCounter = 0;

function turnToContent(turn: DemoTurn): LanguageModelV4Content[] {
  const content: LanguageModelV4Content[] = [];
  if ("text" in turn && turn.text) content.push({ type: "text", text: turn.text });
  if ("toolCalls" in turn) {
    for (const call of turn.toolCalls) {
      content.push({
        type: "tool-call",
        toolCallId: `demo-call-${++callCounter}`,
        toolName: call.toolName,
        input: JSON.stringify(call.input),
      });
    }
  }
  return content;
}

/** Split text into word-ish chunks so the UI streams like a real model. */
export function chunkText(text: string): string[] {
  return text.match(/\S+\s*|\s+/g) ?? [text];
}

/**
 * A deterministic language model used when no API key is configured.
 *
 * It implements the real AI SDK model interface (via `MockLanguageModelV4`),
 * so every code path — streaming, tool calls, structured output, usage — is
 * the same as with Claude. Only the words differ.
 */
export function createDemoModel(responder: DemoResponder, opts: DemoModelOptions = {}) {
  const chunkDelayInMs = opts.chunkDelayMs ?? 15;

  const respond = async (options: LanguageModelV4CallOptions) => {
    const ctx = toDemoContext(options.prompt);
    const turn = await responder(ctx);
    const inputText = JSON.stringify(options.prompt);
    const outputText = "text" in turn && turn.text ? turn.text : JSON.stringify(turn);
    return { turn, usage: usageFor(inputText, outputText) };
  };

  return new MockLanguageModelV4({
    provider: "demo",
    modelId: opts.modelId ?? "demo-model",
    doGenerate: async (options) => {
      const { turn, usage } = await respond(options);
      const hasTools = "toolCalls" in turn && turn.toolCalls.length > 0;
      return {
        content: turnToContent(turn),
        finishReason: { unified: hasTools ? "tool-calls" : "stop", raw: undefined },
        usage,
        warnings: [],
      };
    },
    doStream: async (options) => {
      const { turn, usage } = await respond(options);
      const chunks: LanguageModelV4StreamPart[] = [{ type: "stream-start", warnings: [] }];
      if ("text" in turn && turn.text) {
        chunks.push({ type: "text-start", id: "t1" });
        for (const delta of chunkText(turn.text)) chunks.push({ type: "text-delta", id: "t1", delta });
        chunks.push({ type: "text-end", id: "t1" });
      }
      const hasTools = "toolCalls" in turn && turn.toolCalls.length > 0;
      for (const part of turnToContent(turn)) {
        if (part.type === "tool-call") chunks.push(part);
      }
      chunks.push({
        type: "finish",
        finishReason: { unified: hasTools ? "tool-calls" : "stop", raw: undefined },
        usage,
      });
      return { stream: simulateReadableStream({ chunks, chunkDelayInMs, initialDelayInMs: chunkDelayInMs * 4 }) };
    },
  });
}
