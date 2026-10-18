import type { DemoResponder } from "@portfolio/ai/server";

/** Pull an arithmetic expression out of a question, e.g. "what is (12.5 * 4) + 3?" */
export function extractExpression(question: string): string | null {
  const candidates = question.match(/[-+*/^%().\d\s]+|sqrt\([^)]*\)/gi) ?? [];
  const best = candidates.map((c) => c.trim()).filter((c) => /\d/.test(c) && /[-+*/^%]/.test(c.replace(/^-/, "")));
  return best.sort((a, b) => b.length - a.length)[0] ?? null;
}

function searchQuery(question: string): string {
  return question
    .replace(/^(please\s+)?(tell me|explain|what is|what are|who is|who was|summari[sz]e|find out|research)\s+/i, "")
    .replace(/[?.!]+$/, "")
    .slice(0, 120);
}

/**
 * Scripted planner used in demo mode. It follows the same plan a real model
 * would (search → fetch → summarize → answer, or calculator → answer) and
 * reacts to tool errors, so the trace UI, step limit and error paths are all
 * exercised without an API key. Tool execution is real.
 */
export const agentDemoResponder: DemoResponder = ({ lastUserText, toolResults }) => {
  const question = lastUserText.trim();
  const last = toolResults.at(-1);

  if (!last) {
    const expr = extractExpression(question);
    if (expr)
      return {
        text: "I'll compute that with the calculator.",
        toolCalls: [{ toolName: "calculator", input: { expression: expr } }],
      };
    return {
      text: "Let me search for sources first.",
      toolCalls: [{ toolName: "search_web", input: { query: searchQuery(question) } }],
    };
  }

  // Tool errors arrive as plain strings.
  if (typeof last.output === "string") {
    return {
      text: `**Demo mode:** a tool call failed (${last.output}). In live mode the model would try another approach; here the run stops gracefully.`,
    };
  }

  const out = last.output as Record<string, unknown>;
  switch (last.toolName) {
    case "calculator":
      return { text: `**Demo mode answer:** \`${String(out.expression)}\` = **${String(out.result)}**.` };
    case "search_web": {
      const results = (out.results as Array<{ url: string; title: string }>) ?? [];
      if (results.length === 0)
        return { text: "**Demo mode:** the search returned no results. Try different keywords." };
      return {
        text: `Reading the top result: ${results[0]!.title}.`,
        toolCalls: [{ toolName: "fetch_url", input: { url: results[0]!.url } }],
      };
    }
    case "fetch_url":
      return { toolCalls: [{ toolName: "summarize", input: { sourceId: out.sourceId, focus: question } }] };
    case "summarize":
      return {
        text: `**Demo mode answer** (extractive summary, no LLM):\n\n${String(out.summary)}\n\nSource: ${String(out.url)}`,
      };
    default:
      return { text: "**Demo mode:** done." };
  }
};

/** Extractive summary for demo mode: the sentences that best match the focus. */
export async function demoSummarize(text: string, focus: string): Promise<string> {
  const words = new Set(focus.toLowerCase().match(/[a-z]{4,}/g) ?? []);
  const sentences = (text.replace(/\s+/g, " ").match(/[^.!?]{20,}[.!?]/g) ?? [text.slice(0, 400)]).slice(0, 80);
  const scored = sentences.map((s, i) => ({
    s: s.trim(),
    i,
    score: (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => words.has(w)).length,
  }));
  const picked = [...scored]
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, 3)
    .sort((a, b) => a.i - b.i);
  return picked.map((p) => p.s).join(" ");
}
