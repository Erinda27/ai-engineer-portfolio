// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { FetchBlockedError, safeFetch } from "./safe-fetch";

type FetchImpl = NonNullable<Parameters<typeof safeFetch>[1]>["fetchImpl"];

const response = (status: number, body: string, headers: Record<string, string> = {}) =>
  new Response(status >= 300 && status < 400 ? null : body, { status, headers });

describe("safeFetch", () => {
  it("returns text for allowed content types", async () => {
    const fetchImpl = vi.fn(async () =>
      response(200, "<p>hi</p>", { "content-type": "text/html; charset=utf-8" }),
    ) as unknown as FetchImpl;
    const res = await safeFetch("https://example.com/", { fetchImpl });
    expect(res).toMatchObject({ status: 200, contentType: "text/html", body: "<p>hi</p>", truncated: false });
  });

  it("blocks a redirect to a private address", async () => {
    const fetchImpl = vi.fn(async () =>
      response(302, "", { location: "http://169.254.169.254/latest/meta-data" }),
    ) as unknown as FetchImpl;
    await expect(safeFetch("https://example.com/", { fetchImpl })).rejects.toBeInstanceOf(FetchBlockedError);
  });

  it("blocks private URLs before any request is made", async () => {
    const fetchImpl = vi.fn() as unknown as FetchImpl;
    await expect(safeFetch("http://127.0.0.1/admin", { fetchImpl })).rejects.toThrow(/Private/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("limits redirect hops", async () => {
    const fetchImpl = vi.fn(async () =>
      response(301, "", { location: "https://example.com/again" }),
    ) as unknown as FetchImpl;
    await expect(safeFetch("https://example.com/", { fetchImpl, maxRedirects: 2 })).rejects.toThrow(
      /Too many redirects/,
    );
  });

  it("rejects binary content types", async () => {
    const fetchImpl = vi.fn(async () =>
      response(200, "x", { "content-type": "application/octet-stream" }),
    ) as unknown as FetchImpl;
    await expect(safeFetch("https://example.com/file", { fetchImpl })).rejects.toThrow(/Unsupported content type/);
  });

  it("truncates bodies over the byte cap", async () => {
    const fetchImpl = vi.fn(async () =>
      response(200, "a".repeat(5000), { "content-type": "text/plain" }),
    ) as unknown as FetchImpl;
    const res = await safeFetch("https://example.com/", { fetchImpl, maxBytes: 1000 });
    expect(res.truncated).toBe(true);
    expect(res.body.length).toBe(1000);
  });
});
