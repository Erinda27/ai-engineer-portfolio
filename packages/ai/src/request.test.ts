import { describe, expect, it } from "vitest";
import { AppError } from "./errors";
import { createRateLimiter } from "./rate-limit";
import { enforceRateLimit, getClientIp, readJsonBody } from "./request";

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://x.test/api", { method: "POST", body, headers });

describe("request helpers", () => {
  it("reads the first forwarded IP", () => {
    expect(getClientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
    expect(getClientIp(new Headers())).toBe("anonymous");
  });

  it("rejects oversized bodies even without content-length", async () => {
    await expect(readJsonBody(post(JSON.stringify({ a: "x".repeat(100) })), 50)).rejects.toMatchObject({
      code: "payload_too_large",
      status: 413,
    });
  });

  it("rejects invalid JSON", async () => {
    await expect(readJsonBody(post("{nope"), 1000)).rejects.toBeInstanceOf(AppError);
  });

  it("parses valid JSON", async () => {
    await expect(readJsonBody(post('{"q":"hi"}'), 1000)).resolves.toEqual({ q: "hi" });
  });

  it("throws 429 with Retry-After when limited", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 });
    const req = post("{}", { "x-forwarded-for": "9.9.9.9" });
    enforceRateLimit(req, limiter);
    try {
      enforceRateLimit(req, limiter);
      expect.fail("should throw");
    } catch (e) {
      expect(e).toMatchObject({ code: "rate_limited", status: 429 });
      expect((e as { headers: Record<string, string> }).headers["Retry-After"]).toBeDefined();
    }
  });
});
