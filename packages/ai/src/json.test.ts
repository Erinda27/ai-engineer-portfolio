import { describe, expect, it } from "vitest";
import { extractJson } from "./json";

describe("extractJson", () => {
  it("parses plain JSON", () => {
    expect(extractJson('{"a":1}')).toEqual({ ok: true, value: { a: 1 } });
  });
  it("parses fenced JSON", () => {
    expect(extractJson('Here:\n```json\n{"a":[1,2]}\n```')).toEqual({ ok: true, value: { a: [1, 2] } });
  });
  it("finds JSON after prose, ignoring braces in strings", () => {
    expect(extractJson('Sure! {"note":"use } carefully","n":2} hope that helps')).toEqual({
      ok: true,
      value: { note: "use } carefully", n: 2 },
    });
  });
  it("reports malformed output", () => {
    const r = extractJson('{"a": 1,');
    expect(r.ok).toBe(false);
  });
  it("reports empty output", () => {
    expect(extractJson("   ")).toMatchObject({ ok: false });
  });
});
