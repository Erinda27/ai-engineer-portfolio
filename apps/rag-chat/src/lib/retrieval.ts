import type { Chunk } from "./chunk";
import { tokenize } from "./tokenize";

/**
 * Hybrid lexical retrieval that runs entirely in the browser:
 *  - BM25 for exact keyword relevance
 *  - cosine similarity over feature-hashed term vectors (with character
 *    trigrams) for fuzzy matches such as typos and word variants.
 *
 * This keeps the demo free (no embedding API, no vector DB) and stateless on
 * the server. `Retriever` is an interface so a pgvector/embedding backend can
 * replace it without touching the UI.
 */
export interface ScoredChunk {
  chunk: Chunk;
  score: number;
  bm25: number;
  vector: number;
}

export interface Retriever {
  search(query: string, k: number): ScoredChunk[];
  readonly size: number;
}

const DIM = 1024;
const K1 = 1.4;
const B = 0.75;

function hash(s: string): number {
  // FNV-1a 32-bit
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** L2-normalised hashed bag of words + trigrams. */
export function embedLocal(text: string): Float32Array {
  const v = new Float32Array(DIM);
  const tokens = tokenize(text);
  for (const t of tokens) {
    v[hash(t) % DIM]! += 1;
    const padded = `#${t}#`;
    for (let i = 0; i + 3 <= padded.length; i++) v[hash(padded.slice(i, i + 3)) % DIM]! += 0.3;
  }
  let norm = 0;
  for (const x of v) norm += x * x;
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < DIM; i++) v[i]! /= norm;
  return v;
}

function cosine(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i]! * b[i]!;
  return dot;
}

export interface HybridOptions {
  /** Weight of BM25 vs vector score after normalisation (0..1). */
  alpha?: number;
  /** Drop results whose combined score is below this (0..1). */
  minScore?: number;
}

/** Build an in-memory hybrid index over chunks. O(n) build, O(n) query: fine for a few thousand chunks. */
export function createHybridRetriever(
  chunks: Chunk[],
  { alpha = 0.6, minScore = 0.08 }: HybridOptions = {},
): Retriever {
  const docs = chunks.map((chunk) => {
    const terms = tokenize(chunk.text);
    const tf = new Map<string, number>();
    for (const t of terms) tf.set(t, (tf.get(t) ?? 0) + 1);
    return { chunk, tf, length: terms.length, vec: embedLocal(chunk.text) };
  });
  const avgLen = docs.reduce((s, d) => s + d.length, 0) / (docs.length || 1);
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const N = docs.length;
  const idf = (t: string) => {
    const n = df.get(t) ?? 0;
    return Math.log(1 + (N - n + 0.5) / (n + 0.5));
  };

  return {
    size: N,
    search(query, k) {
      const qTerms = [...new Set(tokenize(query))];
      if (qTerms.length === 0 || N === 0) return [];
      const qVec = embedLocal(query);

      const raw = docs.map((d) => {
        let bm25 = 0;
        for (const t of qTerms) {
          const f = d.tf.get(t);
          if (!f) continue;
          bm25 += idf(t) * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * d.length) / (avgLen || 1))));
        }
        return { chunk: d.chunk, bm25, vector: Math.max(0, cosine(qVec, d.vec)) };
      });

      const maxBm25 = Math.max(...raw.map((r) => r.bm25)) || 1;
      return raw
        .map((r) => ({ ...r, score: alpha * (r.bm25 / maxBm25) + (1 - alpha) * r.vector }))
        .filter((r) => r.score >= minScore && (r.bm25 > 0 || r.vector > 0.2))
        .sort((a, b) => b.score - a.score || a.chunk.id.localeCompare(b.chunk.id))
        .slice(0, k);
    },
  };
}
