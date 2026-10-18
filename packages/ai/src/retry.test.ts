import { describe, expect, it, vi } from "vitest";
import { TimeoutError, withRetry, withTimeout } from "./retry";

describe("withRetry", () => {
  const sleep = () => Promise.resolve();

  it("returns after transient failures", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error("a"))
      .mockRejectedValueOnce(new Error("b"))
      .mockResolvedValue("ok");
    await expect(withRetry(fn, { retries: 2, sleep })).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("stops when shouldRetry says no", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("fatal"));
    await expect(withRetry(fn, { retries: 5, sleep, shouldRetry: () => false })).rejects.toThrow("fatal");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("throws the last error when attempts are exhausted", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("nope"));
    await expect(withRetry(fn, { retries: 1, sleep })).rejects.toThrow("nope");
    expect(fn).toHaveBeenCalledTimes(2);
  });
});

describe("withTimeout", () => {
  it("rejects and aborts the signal when too slow", async () => {
    let aborted = false;
    const p = withTimeout(
      (signal) =>
        new Promise((resolve) => {
          signal.addEventListener("abort", () => (aborted = true));
          setTimeout(resolve, 200);
        }),
      10,
    );
    await expect(p).rejects.toBeInstanceOf(TimeoutError);
    expect(aborted).toBe(true);
  });

  it("resolves fast work", async () => {
    await expect(withTimeout(async () => 42, 100)).resolves.toBe(42);
  });
});
