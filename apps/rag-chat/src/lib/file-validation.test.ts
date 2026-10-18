import { describe, expect, it } from "vitest";
import { validateFileBytes, validateFileMeta } from "./file-validation";

const enc = (s: string) => new TextEncoder().encode(s);

describe("file validation", () => {
  it("rejects unsupported extensions and empty or huge files", () => {
    expect(validateFileMeta({ name: "x.exe", size: 10 }).ok).toBe(false);
    expect(validateFileMeta({ name: "x.txt", size: 0 }).ok).toBe(false);
    expect(validateFileMeta({ name: "x.pdf", size: 50 * 1024 * 1024 }).ok).toBe(false);
  });

  it("accepts real PDFs and text", () => {
    expect(validateFileBytes({ name: "a.pdf", size: 9 }, enc("%PDF-1.7\n"))).toEqual({ ok: true, kind: "pdf" });
    expect(validateFileBytes({ name: "a.md", size: 5 }, enc("# Hi\n"))).toEqual({ ok: true, kind: "text" });
  });

  it("rejects a renamed binary pretending to be a PDF", () => {
    expect(validateFileBytes({ name: "a.pdf", size: 4 }, new Uint8Array([0x4d, 0x5a, 0, 0])).ok).toBe(false);
  });

  it("rejects non-UTF-8 or binary text files", () => {
    expect(validateFileBytes({ name: "a.txt", size: 2 }, new Uint8Array([0xff, 0xfe])).ok).toBe(false);
    expect(validateFileBytes({ name: "a.txt", size: 3 }, new Uint8Array([0x61, 0, 0x62])).ok).toBe(false);
  });
});
