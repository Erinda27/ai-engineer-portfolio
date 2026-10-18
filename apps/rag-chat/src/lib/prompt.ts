import { UNTRUSTED_CONTENT_POLICY, wrapUntrusted } from "@portfolio/ai";
import { z } from "zod";
import { LIMITS } from "./limits";

export const passageSchema = z.object({
  id: z.string().max(200),
  docName: z.string().max(200),
  text: z.string().min(1).max(LIMITS.maxPassageChars),
});
export type Passage = z.infer<typeof passageSchema>;

/** Shape of the `data-sources` part streamed back with every answer. */
export interface SourcesData {
  passages: Array<{ n: number; id: string; docName: string; text: string }>;
}

export const SYSTEM_PROMPT = `You answer questions using only the numbered document passages provided.
- Cite every claim with the passage number in square brackets, e.g. [1] or [2][3].
- If the passages do not contain the answer, say so plainly and do not guess.
- Be concise: a short paragraph or a few bullet points.
${UNTRUSTED_CONTENT_POLICY}`;

/** Render passages as numbered, fenced context. Numbers match the citation chips in the UI. */
export function formatContext(passages: Passage[]): string {
  if (passages.length === 0) return "No passages were retrieved for this question.";
  return passages.map((p, i) => wrapUntrusted(`[${i + 1}] ${p.docName}`, p.text)).join("\n\n");
}

/** Extract citation numbers like [1], [2][3] or [1, 4] from answer text. */
export function parseCitations(text: string): number[] {
  const found = new Set<number>();
  for (const m of text.matchAll(/\[(\d+(?:\s*,\s*\d+)*)\]/g)) {
    for (const n of m[1]!.split(",")) found.add(Number(n.trim()));
  }
  return [...found].sort((a, b) => a - b);
}
