import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  it("allows up to the limit then blocks until the window passes", () => {
    let t = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: () => t });
    expect(limiter.check("ip").ok).toBe(true);
    expect(limiter.check("ip").ok).toBe(true);
    expect(limiter.check("ip")).toMatchObject({ ok: false, remaining: 0 });
    expect(limiter.check("other").ok).toBe(true);
    t = 1001;
    expect(limiter.check("ip").ok).toBe(true);
  });

  it("bounds memory", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 2 });
    limiter.check("a");
    limiter.check("b");
    limiter.check("c");
    // "a" was evicted, so it is allowed again.
    expect(limiter.check("a").ok).toBe(true);
  });
});
