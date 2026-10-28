/**
 * All personal content lives here so the site can be personalised by editing
 * one file. Optional fields (location, email, linkedin) are hidden when left out.
 */
export const site: {
  name: string;
  role: string;
  headline: string;
  summary: string;
  location?: string;
  email?: string;
  links: { github: string; linkedin?: string };
  url: string;
  repoUrl: string;
} = {
  name: "Erinda Simakaj",
  role: "AI Engineer",
  headline: "I build reliable, production-minded AI applications.",
  summary:
    "Full-stack AI engineer focused on retrieval-augmented generation, tool-using agents, structured extraction and evaluation. I care about the boring parts that make AI products trustworthy: tests, guardrails, observability and clear failure modes.",
  links: {
    github: "https://github.com/Erinda27",
  },
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  repoUrl: process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/Erinda27/ai-engineer-portfolio",
};

export interface Project {
  slug: string;
  name: string;
  summary: string;
  highlights: string[];
  tech: string[];
  demoUrl?: string;
  repoPath: string;
}

/** Live URLs come from env so the same code works before and after deploying. */
export const projects: Project[] = [
  {
    slug: "rag-chat",
    name: "RAG Document Q&A",
    summary:
      "Upload PDFs or text and ask questions. Answers stream back with numbered citations to the exact passages used.",
    highlights: [
      "Hybrid BM25 + vector retrieval",
      "Streaming answers with citations",
      "Prompt-injection-aware context fencing",
    ],
    tech: ["Next.js", "AI SDK", "Claude", "unpdf", "Vitest"],
    demoUrl: process.env.NEXT_PUBLIC_RAG_CHAT_URL,
    repoPath: "apps/rag-chat",
  },
  {
    slug: "research-agent",
    name: "Research Agent",
    summary:
      "A tool-using agent that searches, fetches pages, calculates and summarises, with a visible step-by-step trace.",
    highlights: ["Step limit + per-tool error handling", "SSRF-protected URL fetching", "Safe calculator (no eval)"],
    tech: ["AI SDK tools", "Claude", "Zod", "Playwright"],
    demoUrl: process.env.NEXT_PUBLIC_RESEARCH_AGENT_URL,
    repoPath: "apps/research-agent",
  },
  {
    slug: "extractor",
    name: "Structured Extractor",
    summary:
      "Paste an invoice, résumé or email and get schema-validated JSON, with automatic retries when validation fails.",
    highlights: ["Zod schemas as the contract", "Validation-error feedback retries", "One-click JSON download"],
    tech: ["Zod", "AI SDK", "Claude", "React Testing Library"],
    demoUrl: process.env.NEXT_PUBLIC_EXTRACTOR_URL,
    repoPath: "apps/extractor",
  },
  {
    slug: "eval-dashboard",
    name: "LLM Eval Dashboard",
    summary: "Run a prompt test suite against a model and track pass rate, latency and token cost across runs.",
    highlights: [
      "Exact-match, rubric and LLM-as-judge scorers",
      "Charts for pass rate, latency and cost",
      "Runs stored locally and exportable",
    ],
    tech: ["Recharts", "AI SDK", "Claude", "Vitest"],
    demoUrl: process.env.NEXT_PUBLIC_EVAL_DASHBOARD_URL,
    repoPath: "apps/eval-dashboard",
  },
];

export const skills: Array<{ group: string; items: string[] }> = [
  {
    group: "AI engineering",
    items: ["RAG & retrieval", "Tool-using agents", "Structured outputs", "LLM evaluation", "Prompt-injection defence"],
  },
  { group: "Languages", items: ["TypeScript", "Python", "SQL"] },
  { group: "Frameworks", items: ["Next.js", "React", "Vercel AI SDK", "Tailwind CSS", "Zod"] },
  { group: "Practices", items: ["Testing (Vitest, Playwright)", "CI/CD", "Accessibility", "Observability"] },
];
