import { describe, expect, it } from "vitest";
import { chunkDocument, normalizeText } from "./chunk";

const doc = (text: string) => ({ id: "d", name: "Doc", text });

describe("chunkDocument", () => {
  it("returns no chunks for empty text", () => {
    expect(chunkDocument(doc("   \n\n "))).toEqual([]);
  });

  it("keeps short documents in a single chunk", () => {
    const chunks = chunkDocument(doc("Hello world. Short doc."));
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toMatchObject({ id: "d#0", docName: "Doc", text: "Hello world. Short doc." });
  });

  it("splits long text into bounded chunks on sentence boundaries", () => {
    const sentence = "The quick brown fox jumps over the lazy dog. ";
    const chunks = chunkDocument(doc(sentence.repeat(100)), { size: 300, overlap: 50 });
    expect(chunks.length).toBeGreaterThan(5);
    for (const c of chunks) {
      expect(c.text.length).toBeLessThanOrEqual(300);
      expect(c.text.trim().endsWith(".")).toBe(true);
    }
  });

  it("overlaps consecutive chunks", () => {
    const text = Array.from({ length: 40 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
    const [a, b] = chunkDocument(doc(text), { size: 200, overlap: 60 });
    const tailWords = a!.text.split(" ").slice(-3).join(" ");
    expect(b!.text).toContain(tailWords);
  });

  it("hard-splits giant sentences instead of producing huge chunks", () => {
    const chunks = chunkDocument(doc("x".repeat(5000)), { size: 1000, overlap: 100 });
    expect(Math.max(...chunks.map((c) => c.text.length))).toBeLessThanOrEqual(1000);
  });

  it("rejects overlap >= size", () => {
    expect(() => chunkDocument(doc("a"), { size: 100, overlap: 100 })).toThrow();
  });
});

describe("normalizeText", () => {
  it("re-joins hyphenated line breaks and collapses spaces", () => {
    expect(normalizeText("infor-\nmation   is\n\n\n\nhere")).toBe("information is\n\nhere");
  });
});
