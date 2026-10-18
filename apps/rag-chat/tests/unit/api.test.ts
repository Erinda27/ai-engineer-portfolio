// @vitest-environment node
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { POST as chat } from "@/app/api/chat/route";
import { POST as ingest } from "@/app/api/ingest/route";

const userMessage = (text: string) => ({ id: "m1", role: "user", parts: [{ type: "text", text }] });

function chatRequest(body: unknown, ip = "1.1.1.1") {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

describe("POST /api/chat (demo mode)", () => {
  it("streams sources then a cited answer", async () => {
    const res = await chat(
      chatRequest({
        messages: [userMessage("What is the stipend?")],
        passages: [{ id: "d#0", docName: "Policy", text: "The home office stipend is 600 EUR." }],
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('"type":"data-sources"');
    expect(body).toContain("600");
    expect(body).toContain("[1]");
  });

  it("rejects an empty question", async () => {
    const res = await chat(chatRequest({ messages: [userMessage("  ")], passages: [] }, "2.2.2.2"));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "bad_request" } });
  });

  it("rejects malformed bodies", async () => {
    const res = await chat(chatRequest({ messages: "nope" }, "3.3.3.3"));
    expect(res.status).toBe(400);
  });

  it("rate limits per IP", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 25; i++) {
      const res = await chat(chatRequest({ messages: "bad" }, "4.4.4.4"));
      statuses.push(res.status);
    }
    expect(statuses).toContain(429);
  });
});

describe("POST /api/ingest", () => {
  const upload = (file: File, ip = "5.5.5.5") => {
    const form = new FormData();
    form.append("file", file);
    return ingest(
      new Request("http://localhost/api/ingest", { method: "POST", body: form, headers: { "x-forwarded-for": ip } }),
    );
  };

  it("returns text for a valid markdown file", async () => {
    const res = await upload(new File(["# Title\n\nSome content."], "notes.md", { type: "text/markdown" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ name: "notes.md", text: "# Title\n\nSome content.", truncated: false });
  });

  it("extracts text from a real PDF", async () => {
    const bytes = await readFile(new URL("../fixtures/sample.pdf", import.meta.url));
    const res = await upload(new File([bytes], "sample.pdf", { type: "application/pdf" }), "8.8.8.8");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.pages).toBe(1);
    expect(body.text).toContain("parking allowance is 80 EUR");
  });

  it("rejects disallowed file types", async () => {
    const res = await upload(new File(["MZ"], "evil.exe"), "6.6.6.6");
    expect(res.status).toBe(415);
  });

  it("rejects a fake PDF", async () => {
    const res = await upload(new File(["hello"], "fake.pdf", { type: "application/pdf" }), "7.7.7.7");
    expect(res.status).toBe(415);
  });
});
