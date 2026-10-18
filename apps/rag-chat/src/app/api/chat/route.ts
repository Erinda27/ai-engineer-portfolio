import {
  AppError,
  enforceRateLimit,
  errorResponse,
  headersFromError,
  readJsonBody,
  resolveModel,
  toAppError,
} from "@portfolio/ai/server";
import { createUIMessageStream, createUIMessageStreamResponse, streamText, toUIMessageStream } from "ai";
import { LIMITS } from "@/lib/limits";
import { SYSTEM_PROMPT, type SourcesData } from "@/lib/prompt";
import { ragDemoResponder } from "@/lib/demo";
import { chatBodySchema, buildModelMessages } from "@/server/chat-request";
import { chatLimiter } from "@/server/limiter";

export const runtime = "nodejs";
// Vercel Hobby allows up to 60s; streaming keeps the connection alive well within that.
export const maxDuration = 60;

export async function POST(req: Request) {
  let rateHeaders: Record<string, string> = {};
  try {
    rateHeaders = enforceRateLimit(req, chatLimiter);
    const parsed = chatBodySchema.safeParse(await readJsonBody(req, LIMITS.maxChatBodyBytes));
    if (!parsed.success) throw new AppError("bad_request", "Invalid chat request.", 400);

    const { messages, passages } = buildModelMessages(parsed.data);
    const { model } = resolveModel(ragDemoResponder);

    const stream = createUIMessageStream({
      execute: ({ writer }) => {
        writer.write({ type: "start" });
        const sources: SourcesData = { passages: passages.map((p, i) => ({ n: i + 1, ...p })) };
        writer.write({ type: "data-sources", data: sources });

        const result = streamText({
          model,
          instructions: SYSTEM_PROMPT,
          messages,
          maxOutputTokens: 1_200,
          maxRetries: 2,
          abortSignal: AbortSignal.any([req.signal, AbortSignal.timeout(45_000)]),
        });
        writer.merge(toUIMessageStream({ stream: result.stream, sendStart: false }));
      },
      // Errors mid-stream reach the client as a friendly message, never a stack trace.
      onError: (error) => toAppError(error).message,
    });

    return createUIMessageStreamResponse({ stream, headers: rateHeaders });
  } catch (error) {
    return errorResponse(error, { ...rateHeaders, ...headersFromError(error) });
  }
}
