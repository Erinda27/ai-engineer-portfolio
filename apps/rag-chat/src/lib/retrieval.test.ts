import { describe, expect, it } from "vitest";
import type { Chunk } from "./chunk";
import { chunkDocument } from "./chunk";
import { createHybridRetriever, embedLocal } from "./retrieval";
import { SAMPLE_DOC } from "./sample-doc";

const mk = (id: string, text: string): Chunk => ({ id, docId: "d", docName: "Doc", index: 0, text });

describe("createHybridRetriever", () => {
  const chunks = [
    mk("a", "The home office stipend is 600 EUR for desks and chairs."),
    mk("b", "Hotel costs are reimbursed up to 220 EUR per night in Zurich."),
    mk("c", "Lost devices must be reported to the security team within 24 hours."),
  ];
  const retriever = createHybridRetriever(chunks);

  it("ranks the most relevant chunk first", () => {
    expect(retriever.search("How much is the home office stipend?", 3)[0]!.chunk.id).toBe("a");
    expect(retriever.search("hotel limit zurich", 3)[0]!.chunk.id).toBe("b");
  });

  it("tolerates word variants via stemming", () => {
    expect(retriever.search("reporting a lost device", 1)[0]!.chunk.id).toBe("c");
  });

  it("respects k and returns nothing for irrelevant or empty queries", () => {
    expect(retriever.search("stipend hotel device", 2)).toHaveLength(2);
    expect(retriever.search("quantum chromodynamics", 3)).toEqual([]);
    expect(retriever.search("the and of", 3)).toEqual([]);
  });

  it("handles an empty index", () => {
    expect(createHybridRetriever([]).search("anything", 3)).toEqual([]);
  });

  it("finds the right section of the sample document", () => {
    const r = createHybridRetriever(
      chunkDocument({ id: "s", name: "sample", text: SAMPLE_DOC.text }, { size: 500, overlap: 80 }),
    );
    const top = r
      .search("How many days can I work from another country?", 2)
      .map((x) => x.chunk.text)
      .join(" ");
    expect(top).toContain("20 working days");
  });
});

describe("embedLocal", () => {
  it("is L2-normalised", () => {
    const v = embedLocal("remote work policy");
    const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    expect(norm).toBeCloseTo(1, 5);
  });
});
