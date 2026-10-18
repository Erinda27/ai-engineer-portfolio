import { createRateLimiter } from "@portfolio/ai/server";

export const agentLimiter = createRateLimiter({
  limit: Number(process.env.RATE_LIMIT_PER_MINUTE ?? 10),
  windowMs: 60_000,
});
