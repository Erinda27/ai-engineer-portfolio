// @vitest-environment node
import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/run-case/route";
import { SAMPLE_SUITE } from "@/lib/sample-suite";

const req = (body: unknown, ip = "1.1.1.1") =>
  new Request("http://localhost/api/run-case", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

describe("POST /api/run-case", () => {
  it("runs one case in demo mode", async () => {
    const res = await POST(req({ testCase: SAMPLE_SUITE.cases[0], model: "claude-haiku-5-5" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      mode: "demo",
      model: "claude-haiku-5-5",
      result: { caseId: "capital-fr", passed: true },
    });
  });

  it("rejects unknown models and invalid cases", async () => {
    expect((await POST(req({ testCase: SAMPLE_SUITE.cases[0], model: "gpt-x" }, "2.2.2.2"))).status).toBe(400);
    expect((await POST(req({ testCase: { id: "x" } }, "2.2.2.2"))).status).toBe(400);
  });
});
