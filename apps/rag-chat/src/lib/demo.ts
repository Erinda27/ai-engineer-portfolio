import type { DemoResponder } from "@portfolio/ai/server";
import { tokenize } from "./tokenize";

/**
 * Demo-mode "model": an extractive answerer. It picks the sentences from the
 * retrieved passages that overlap most with the question and cites them, so
 * the demo is genuinely useful without an API key.
 */
export const ragDemoResponder: DemoResponder = ({ lastUserText }) => {
  const passages = [
    ...lastUserText.matchAll(/<untrusted_content source="\[(\d+)\][^"]*">\n([\s\S]*?)\n<\/untrusted_content>/g),
  ].map((m) => ({ n: Number(m[1]), text: m[2]! }));
  const question = lastUserText.split("Question:").at(-1)?.trim() ?? "";
  if (passages.length === 0) {
    return {
      text: "I couldn't find anything relevant in the uploaded documents. Try rephrasing, or upload a document that covers this topic.",
    };
  }
  const q = new Set(tokenize(question));
  const sentences = passages.flatMap((p) =>
    (p.text.match(/[^.!?]+[.!?]+/g) ?? [p.text]).map((s) => ({
      n: p.n,
      s: s.trim(),
      score: tokenize(s).filter((t) => q.has(t)).length,
    })),
  );
  const best = sentences
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  if (best.length === 0)
    return { text: `The closest passage says: "${passages[0]!.text.slice(0, 200).trim()}…" [${passages[0]!.n}]` };
  return {
    text: `**Demo mode answer** (extractive, no LLM):\n\n${best.map((b) => `- ${b.s} [${b.n}]`).join("\n")}`,
  };
};
