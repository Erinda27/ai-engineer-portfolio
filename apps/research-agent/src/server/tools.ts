import { UNTRUSTED_CONTENT_POLICY, wrapUntrusted } from "@portfolio/ai";
import { generateText, tool, type LanguageModel } from "ai";
import { z } from "zod";
import { CalcError, evaluate } from "@/lib/calculator";
import { htmlToText } from "@/lib/html";
import { safeFetch, type SafeFetchOptions } from "./safe-fetch";

/** Per-run budgets: fetched content can't talk the agent into unbounded tool use. */
export const TOOL_BUDGETS = { search: 4, fetch: 4, summarize: 3 } as const;
const MAX_SOURCE_CHARS = 6_000;

export interface FetchedSource {
  id: string;
  url: string;
  title: string;
  text: string;
}

export interface ToolDeps {
  /** Model used by the summarizer tool (same as the agent's). */
  model: LanguageModel;
  /** Network access, injectable so tests never hit the internet. */
  fetchText?: (
    url: string,
    opts: SafeFetchOptions,
  ) => Promise<{ url: string; contentType: string; body: string; truncated: boolean }>;
  searchImpl?: (query: string, signal?: AbortSignal) => Promise<SearchHit[]>;
  /** Demo mode summarises extractively instead of calling a model. */
  summarizeImpl?: (text: string, focus: string) => Promise<string>;
}

export interface SearchHit {
  title: string;
  url: string;
  snippet: string;
}

/** Wikipedia's public search API: free, keyless, and a fixed host (no SSRF surface). */
export async function wikipediaSearch(query: string, signal?: AbortSignal): Promise<SearchHit[]> {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: query,
    format: "json",
    srlimit: "5",
    origin: "*",
  }).toString();
  const res = await fetch(url, {
    signal: AbortSignal.any([AbortSignal.timeout(6_000), ...(signal ? [signal] : [])]),
    headers: { "user-agent": "PortfolioResearchAgent/1.0 (+demo)" },
  });
  if (!res.ok) throw new Error(`Search failed with status ${res.status}.`);
  const data = (await res.json()) as { query?: { search?: Array<{ title: string; snippet: string }> } };
  return (data.query?.search ?? []).map((r) => ({
    title: r.title,
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(r.title.replace(/ /g, "_"))}`,
    snippet: htmlToText(r.snippet).text,
  }));
}

function budget(limit: number, name: string) {
  let used = 0;
  return () => {
    if (++used > limit) throw new Error(`${name} budget exhausted (${limit} per run). Answer with what you have.`);
  };
}

/**
 * Create the tool set for a single agent run. State (fetched sources, budgets)
 * is scoped to the run, so concurrent requests never share data.
 */
export function createTools(deps: ToolDeps) {
  const sources = new Map<string, FetchedSource>();
  const spendSearch = budget(TOOL_BUDGETS.search, "Search");
  const spendFetch = budget(TOOL_BUDGETS.fetch, "Fetch");
  const spendSummarize = budget(TOOL_BUDGETS.summarize, "Summarize");
  const search = deps.searchImpl ?? wikipediaSearch;
  const fetchText = deps.fetchText ?? safeFetch;

  const tools = {
    search_web: tool({
      description: "Search Wikipedia for pages relevant to a query. Returns titles, URLs and short snippets.",
      inputSchema: z.object({ query: z.string().min(2).max(200).describe("Search keywords") }),
      execute: async ({ query }, { abortSignal }) => {
        spendSearch();
        const hits = await search(query, abortSignal);
        return { results: hits.slice(0, 5) };
      },
    }),

    fetch_url: tool({
      description:
        "Fetch a public web page (http/https only) and return its readable text as untrusted content plus a sourceId for the summarizer.",
      inputSchema: z.object({ url: z.string().url().max(2_000) }),
      execute: async ({ url }, { abortSignal }) => {
        spendFetch();
        const res = await fetchText(url, { signal: abortSignal });
        const { title, text } = res.contentType.includes("html")
          ? htmlToText(res.body)
          : { title: url, text: res.body };
        if (!text.trim()) throw new Error("The page had no readable text.");
        const id = `source-${sources.size + 1}`;
        sources.set(id, { id, url: res.url, title: title || res.url, text });
        return {
          sourceId: id,
          url: res.url,
          title: title || res.url,
          truncated: res.truncated || text.length > MAX_SOURCE_CHARS,
          content: wrapUntrusted(res.url, text.slice(0, MAX_SOURCE_CHARS)),
        };
      },
    }),

    calculator: tool({
      description:
        "Evaluate an arithmetic expression, e.g. '(42 * 1.2) / 7' or 'sqrt(2) ^ 3'. Supports + - * / % ^, sqrt, log, ln, abs, round, min, max, pi, e.",
      inputSchema: z.object({ expression: z.string().min(1).max(300) }),
      execute: async ({ expression }) => {
        try {
          return { expression, result: evaluate(expression) };
        } catch (e) {
          // Re-throw with a clean message; the SDK reports it to the model as a tool error.
          throw new Error(e instanceof CalcError ? e.message : "Could not evaluate the expression.");
        }
      },
    }),

    summarize: tool({
      description: "Summarize a previously fetched source (by sourceId) with an optional focus question.",
      inputSchema: z.object({
        sourceId: z.string().regex(/^source-\d+$/),
        focus: z.string().max(300).default("the key facts"),
      }),
      execute: async ({ sourceId, focus }, { abortSignal }) => {
        spendSummarize();
        const source = sources.get(sourceId);
        if (!source) throw new Error(`Unknown sourceId "${sourceId}". Fetch a page first.`);
        const text = source.text.slice(0, 12_000);
        const summary = deps.summarizeImpl
          ? await deps.summarizeImpl(text, focus)
          : (
              await generateText({
                model: deps.model,
                instructions: `You write faithful, concise summaries (max 120 words). ${UNTRUSTED_CONTENT_POLICY}`,
                prompt: `Focus: ${focus}\n\n${wrapUntrusted(source.url, text)}`,
                maxOutputTokens: 400,
                abortSignal,
              })
            ).text;
        return { sourceId, url: source.url, summary };
      },
    }),
  };

  return { tools, sources };
}

export type AgentTools = ReturnType<typeof createTools>["tools"];
