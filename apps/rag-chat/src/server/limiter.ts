import { createRateLimiter } from "@portfolio/ai/server";

const perMinute = Number(process.env.RATE_LIMIT_PER_MINUTE ?? 20);

// Module scope: shared by all requests handled by this serverless instance.
export const chatLimiter = createRateLimiter({ limit: perMinute, windowMs: 60_000 });
export const ingestLimiter = createRateLimiter({ limit: Math.max(5, Math.floor(perMinute / 2)), windowMs: 60_000 });
