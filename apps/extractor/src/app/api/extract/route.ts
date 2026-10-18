import {
  AppError,
  createRateLimiter,
  enforceRateLimit,
  errorResponse,
  getAIConfig,
  headersFromError,
  readJsonBody,
  resolveModel,
  withTimeout,
} from "@portfolio/ai/server";
import { z } from "zod";
import { MAX_INPUT_CHARS, SCHEMA_IDS, type SchemaId } from "@/lib/schemas";
import { extractorDemoResponder } from "@/server/demo-extract";
import { extract } from "@/server/extract";

export const runtime = "nodejs";
export const maxDuration = 60;

const limiter = createRateLimiter({ limit: Number(process.env.RATE_LIMIT_PER_MINUTE ?? 15), windowMs: 60_000 });

const bodySchema = z.object({
  schemaId: z.enum(SCHEMA_IDS as [SchemaId, ...SchemaId[]]),
  text: z.string(),
});

export interface ExtractResponse {
  ok: boolean;
  data?: unknown;
  attempts: Array<{ attempt: number; ok: boolean; errors: string[] }>;
  usage: { inputTokens: number; outputTokens: number };
  mode: "live" | "demo";
  model: string;
}

export async function POST(req: Request) {
  let rateHeaders: Record<string, string> = {};
  try {
    rateHeaders = enforceRateLimit(req, limiter);
    const parsed = bodySchema.safeParse(await readJsonBody(req, MAX_INPUT_CHARS * 4 + 1024));
    if (!parsed.success) throw new AppError("bad_request", "Choose a schema and provide text.", 400);
    const text = parsed.data.text.trim();
    if (!text) throw new AppError("bad_request", "Paste some text to extract from.", 400);
    if (text.length > MAX_INPUT_CHARS) {
      throw new AppError(
        "payload_too_large",
        `Input is limited to ${MAX_INPUT_CHARS.toLocaleString("en")} characters.`,
        413,
      );
    }

    const config = getAIConfig();
    const { model } = resolveModel(extractorDemoResponder, { chunkDelayMs: 0 });
    const result = await withTimeout(
      (signal) => extract(model, parsed.data.schemaId, text, signal),
      50_000,
      req.signal,
    );

    const body: ExtractResponse = {
      ok: result.ok,
      data: result.data,
      attempts: result.attempts,
      usage: result.usage,
      mode: config.mode,
      model: config.mode === "live" ? config.modelId : "demo-heuristics",
    };
    // 422: the request was fine but the model never produced valid data.
    return Response.json(body, { status: result.ok ? 200 : 422, headers: rateHeaders });
  } catch (error) {
    return errorResponse(error, { ...rateHeaders, ...headersFromError(error) });
  }
}
