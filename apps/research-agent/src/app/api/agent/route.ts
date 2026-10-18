import {
  AppError,
  enforceRateLimit,
  errorResponse,
  getAIConfig,
  headersFromError,
  readJsonBody,
  resolveModel,
  toAppError,
} from "@portfolio/ai/server";
import { createUIMessageStream, createUIMessageStreamResponse, toUIMessageStream } from "ai";
import { z } from "zod";
import { MAX_QUESTION_CHARS, type AgentUIMessage } from "@/lib/types";
import { resolveMaxSteps, runAgent } from "@/server/agent";
import { agentDemoResponder, demoSummarize } from "@/server/demo";
import { agentLimiter } from "@/server/limiter";
import { createTools } from "@/server/tools";

export const runtime = "nodejs";
// Multi-step runs need headroom; 60s is the Vercel Hobby maximum.
export const maxDuration = 60;

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), parts: z.array(z.looseObject({ type: z.string() })) }))
    .min(1)
    .max(40),
});

export async function POST(req: Request) {
  let rateHeaders: Record<string, string> = {};
  try {
    rateHeaders = enforceRateLimit(req, agentLimiter);
    const parsed = bodySchema.safeParse(await readJsonBody(req, 64 * 1024));
    if (!parsed.success) throw new AppError("bad_request", "Invalid request.", 400);

    // Each run answers the latest question; earlier turns are shown in the UI only.
    const last = parsed.data.messages.at(-1)!;
    const question = last.parts
      .map((p) => (p.type === "text" && typeof p.text === "string" ? p.text : ""))
      .join("")
      .trim();
    if (last.role !== "user" || !question) throw new AppError("bad_request", "Please enter a question.", 400);
    if (question.length > MAX_QUESTION_CHARS)
      throw new AppError("payload_too_large", `Questions are limited to ${MAX_QUESTION_CHARS} characters.`, 413);

    const config = getAIConfig();
    const { model } = resolveModel(agentDemoResponder, { chunkDelayMs: 25 });
    const { tools } = createTools({ model, summarizeImpl: config.mode === "demo" ? demoSummarize : undefined });
    const maxSteps = resolveMaxSteps(process.env.AGENT_MAX_STEPS);

    const stream = createUIMessageStream<AgentUIMessage>({
      execute: async ({ writer }) => {
        writer.write({ type: "start" });
        writer.write({ type: "data-run", data: { maxSteps, mode: config.mode } });
        const result = runAgent({
          model,
          tools,
          question,
          maxSteps,
          abortSignal: AbortSignal.any([req.signal, AbortSignal.timeout(55_000)]),
        });
        writer.merge(toUIMessageStream({ stream: result.stream, sendStart: false }));

        const steps = await result.steps;
        if (steps.length >= maxSteps && steps.at(-1)?.finishReason === "tool-calls") {
          writer.write({
            type: "data-notice",
            data: { level: "warning", message: `Stopped after the ${maxSteps}-step limit.` },
          });
        }
      },
      onError: (error) => toAppError(error).message,
    });
    return createUIMessageStreamResponse({ stream, headers: rateHeaders });
  } catch (error) {
    return errorResponse(error, { ...rateHeaders, ...headersFromError(error) });
  }
}
