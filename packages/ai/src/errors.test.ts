import { APICallError } from "ai";
import { describe, expect, it } from "vitest";
import { errorResponse, isRetryable, toAppError } from "./errors";
import { TimeoutError } from "./retry";

const apiError = (statusCode: number) =>
  new APICallError({ message: "secret user content", url: "https://api", requestBodyValues: {}, statusCode });

describe("toAppError", () => {
  it("maps auth failures to invalid_api_key", () => {
    expect(toAppError(apiError(401)).code).toBe("invalid_api_key");
  });
  it("maps 429 and 5xx as retryable", () => {
    expect(isRetryable(apiError(429))).toBe(true);
    expect(isRetryable(apiError(529))).toBe(true);
    expect(isRetryable(apiError(400))).toBe(false);
  });
  it("maps timeouts", () => {
    expect(toAppError(new TimeoutError(10)).code).toBe("timeout");
  });
  it("never leaks provider messages", async () => {
    const res = errorResponse(apiError(400));
    expect(JSON.stringify(await res.json())).not.toContain("secret user content");
  });
});
