// @vitest-environment node
import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/agent/route";

const req = (messages: unknown, ip = "1.2.3.4") =>
  new Request("http://localhost/api/agent", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({ messages }),
  });

describe("POST /api/agent (demo mode)", () => {
  it("streams a full calculator run with tool parts", async () => {
    const res = await POST(req([{ role: "user", parts: [{ type: "text", text: "What is 6 * 7?" }] }]));
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('"type":"data-run"');
    expect(body).toContain('"toolName":"calculator"');
    expect(body).toContain("42");
  });

  it("rejects empty questions", async () => {
    const res = await POST(req([{ role: "user", parts: [{ type: "text", text: " " }] }], "5.6.7.8"));
    expect(res.status).toBe(400);
  });

  it("rejects overlong questions", async () => {
    const res = await POST(req([{ role: "user", parts: [{ type: "text", text: "x".repeat(1500) }] }], "9.9.9.9"));
    expect(res.status).toBe(413);
  });
});
