// @vitest-environment node
import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/extract/route";
import { SAMPLES } from "@/lib/samples";

const req = (body: unknown, ip: string) =>
  new Request("http://localhost/api/extract", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

describe("POST /api/extract (demo mode)", () => {
  it("returns validated JSON for the invoice sample", async () => {
    const res = await POST(req({ schemaId: "invoice", text: SAMPLES.invoice }, "1.1.1.1"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ ok: true, mode: "demo", data: { total: 2232 } });
    expect(body.attempts).toEqual([{ attempt: 1, ok: true, errors: [] }]);
  });

  it("returns 422 with validation errors when extraction can't be validated", async () => {
    const res = await POST(req({ schemaId: "invoice", text: "hello, nothing to see here" }, "2.2.2.2"));
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.attempts).toHaveLength(3);
    expect(body.attempts[0].errors.join(" ")).toMatch(/lineItems/);
  });

  it("validates input", async () => {
    expect((await POST(req({ schemaId: "invoice", text: "   " }, "3.3.3.3"))).status).toBe(400);
    expect((await POST(req({ schemaId: "passport", text: "x" }, "3.3.3.3"))).status).toBe(400);
    expect((await POST(req({ schemaId: "email", text: "x".repeat(20_001) }, "3.3.3.3"))).status).toBe(413);
  });
});
