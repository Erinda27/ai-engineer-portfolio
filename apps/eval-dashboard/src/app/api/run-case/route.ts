import {
  AppError,
  createRateLimiter,
  enforceRateLimit,
  errorResponse,
  getAIConfig,
  headersFromError,
  readJsonBody,
  resolveModel,
} from "@portfolio/ai/server";
import { z } from "zod";
import { MODEL_OPTIONS, caseSchema } from "@/lib/suite";
import { evalDemoResponder } from "@/server/demo";
import { runCase } from "@/server/run-case";

export const runtime = "nodejs";
// One case per request keeps every call far below serverless time limits.
export const maxDuration = 60;

// Suites run many cases, so the limit is higher than for chat-style apps.
const limiter = createRateLimiter({ limit: Number(process.env.RATE_LIMIT_PER_MINUTE ?? 60), windowMs: 60_000 });

const bodySchema = z.object({ testCase: caseSchema, model: z.enum(MODEL_OPTIONS).optional() });

export async function POST(req: Request) {
  let rateHeaders: Record<string, string> = {};
  try {
    rateHeaders = enforceRateLimit(req, limiter);
    const parsed = bodySchema.safeParse(await readJsonBody(req, 32 * 1024));
    if (!parsed.success) throw new AppError("bad_request", "Invalid test case.", 400);

    const config = getAIConfig();
    const modelId =
      parsed.data.model ?? (MODEL_OPTIONS as readonly string[]).find((m) => m === config.modelId) ?? MODEL_OPTIONS[0];
    const { model } = resolveModel(evalDemoResponder, { modelId });
    // The judge uses the configured default model so grading stays stable across candidate models.
    const { model: judgeModel } = resolveModel(evalDemoResponder, {
      modelId: process.env.JUDGE_MODEL || config.modelId,
    });

    const result = await runCase({ model, judgeModel, pricingModelId: modelId, testCase: parsed.data.testCase });
    return Response.json({ result, mode: config.mode, model: modelId }, { headers: rateHeaders });
  } catch (error) {
    return errorResponse(error, { ...rateHeaders, ...headersFromError(error) });
  }
}
