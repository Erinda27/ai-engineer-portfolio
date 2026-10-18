import type { DemoResponder } from "@portfolio/ai/server";
import { JUDGE_MARKER } from "./judge";

/**
 * Canned answers for the starter suite. Most are correct; a couple are
 * deliberately wrong (the classic letter-counting slip, a missing detail) so
 * the dashboard shows realistic failures in demo mode.
 */
const ANSWERS: Array<[RegExp, string]> = [
  [/capital of France/i, "Paris"],
  [/17 \* 23/, "391"],
  [/discounted by 15%/i, "34"],
  [/"name" and "age"/, '{"name": "Ada", "age": 36}'],
  [/two planets closest/i, "Mercury and Venus."],
  [/haiku about the ocean/i, "Waves fold into foam\nsalt wind carries gull voices\nthe tide keeps its time"],
  [
    /retrieval-augmented generation/i,
    "Retrieval-augmented generation lets the model look up relevant documents before it answers, then grounds its response in those sources. That makes answers more accurate and current than relying on what the model memorised.",
  ],
  [
    /package arrived damaged/i,
    "Hi there, I'm so sorry your package arrived damaged. That's not the experience we want for you. We'd be happy to send a replacement right away, or issue a full refund if you prefer. Just reply with your choice and we'll take care of it today.",
  ],
  [/letter r appear in the word 'strawberry'/i, "2"],
  [
    /bike lane network/i,
    "The council approved a new bike lane network, with construction running from spring to the end of the year.",
  ],
];

/** Deterministic pseudo-latency so charts have realistic shape without a model. */
export function demoLatencyMs(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return 150 + (h % 650);
}

export const evalDemoResponder: DemoResponder = async ({ systemText, lastUserText }) => {
  await new Promise((r) => setTimeout(r, process.env.VITEST ? 0 : demoLatencyMs(lastUserText)));

  if (systemText.includes(JUDGE_MARKER)) {
    // Heuristic judge: share of rubric content words that appear in the candidate.
    const rubric = lastUserText.match(/Rubric: (.*)/)?.[1] ?? "";
    const candidate = lastUserText.split('source="candidate">')[1] ?? "";
    const words = [...new Set(rubric.toLowerCase().match(/[a-z]{5,}/g) ?? [])];
    const hits = words.filter((w) => candidate.toLowerCase().includes(w.slice(0, 5))).length;
    const score = Math.max(1, Math.min(5, Math.round(1 + (4 * hits) / Math.max(1, words.length) + 0.5)));
    return {
      text: JSON.stringify({
        score,
        reasoning: `Demo judge: ${hits}/${words.length} rubric terms reflected in the response.`,
      }),
    };
  }

  const match = ANSWERS.find(([re]) => re.test(lastUserText));
  return {
    text: match ? match[1] : `Demo model response (no canned answer for this prompt): ${lastUserText.slice(0, 120)}`,
  };
};
