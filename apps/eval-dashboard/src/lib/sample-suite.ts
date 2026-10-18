import type { EvalSuite } from "./suite";

/** Starter suite covering every scorer type. Edit or replace it in the UI. */
export const SAMPLE_SUITE: EvalSuite = {
  id: "starter",
  name: "Starter assistant suite",
  description:
    "Small, mixed suite: factual recall, arithmetic, formatting, instruction following and open-ended quality.",
  cases: [
    {
      id: "capital-fr",
      prompt: "What is the capital of France? Answer with the city name only.",
      scorer: { type: "exact", expected: "Paris", caseSensitive: false },
      tags: ["facts"],
    },
    {
      id: "arith-1",
      prompt: "What is 17 * 23? Reply with the number only.",
      scorer: { type: "exact", expected: "391", caseSensitive: false },
      tags: ["math"],
    },
    {
      id: "arith-2",
      prompt:
        "A shirt costs 40 EUR and is discounted by 15%. What is the new price in EUR? Reply with the number only.",
      scorer: { type: "regex", pattern: "^\\s*34(\\.0+)?\\s*(EUR)?\\s*$", flags: "i" },
      tags: ["math"],
    },
    {
      id: "json-format",
      prompt: 'Return a JSON object with keys "name" and "age" for a person named Ada who is 36. Output JSON only.',
      scorer: {
        type: "regex",
        pattern: '^\\s*\\{\\s*"name"\\s*:\\s*"Ada"\\s*,\\s*"age"\\s*:\\s*36\\s*\\}\\s*$',
        flags: "",
      },
      tags: ["format"],
    },
    {
      id: "planets",
      prompt: "Name the two planets closest to the Sun.",
      scorer: { type: "contains", expected: ["Mercury", "Venus"], mode: "all" },
      tags: ["facts"],
    },
    {
      id: "haiku",
      prompt: "Write a haiku about the ocean. Use exactly three lines.",
      scorer: { type: "regex", pattern: "^[^\\n]+\\n[^\\n]+\\n[^\\n]+$", flags: "" },
      tags: ["instructions"],
    },
    {
      id: "explain-rag",
      prompt: "In two or three sentences, explain retrieval-augmented generation to a product manager.",
      scorer: {
        type: "rubric",
        criteria: [
          { description: "Mentions retrieving documents or data", keywords: ["retriev", "search", "fetch", "look up"] },
          {
            description: "Mentions grounding the answer in sources",
            keywords: ["ground", "source", "context", "documents"],
          },
          {
            description: "Mentions a benefit such as accuracy or fresher information",
            keywords: ["accura", "hallucinat", "up-to-date", "current", "fresh"],
          },
        ],
        passThreshold: 0.66,
      },
      tags: ["explanation"],
    },
    {
      id: "refund-email",
      prompt: "Write a short, polite reply to a customer whose package arrived damaged. Offer a replacement or refund.",
      scorer: {
        type: "judge",
        rubric:
          "The reply is polite and empathetic, acknowledges the damaged package, clearly offers both a replacement and a refund, and is under 120 words.",
        passThreshold: 4,
      },
      tags: ["writing"],
    },
    {
      id: "trick-q",
      prompt: "How many times does the letter r appear in the word 'strawberry'? Reply with the number only.",
      scorer: { type: "exact", expected: "3", caseSensitive: false },
      tags: ["reasoning"],
    },
    {
      id: "summarize",
      prompt:
        "Summarize in one sentence: 'The city council approved a new bike lane network after a year of public consultation. Construction starts in March and should finish by December.'",
      scorer: { type: "contains", expected: ["bike lane", "March", "December"], mode: "all" },
      tags: ["summarization"],
    },
  ],
};
