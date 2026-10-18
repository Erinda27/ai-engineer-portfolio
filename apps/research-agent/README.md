# Research Agent

> A tool-using AI agent that searches, reads web pages, calculates and summarises, and shows every step it takes.

![Research agent screenshot](./docs/screenshot.png)

<!-- To add the screenshot: `pnpm --filter @portfolio/research-agent dev`, run
     "Who designed the Eiffel Tower and when was it completed?", expand a tool result,
     and save a 1280×800 screenshot as apps/research-agent/docs/screenshot.png. -->

**Live demo:** [ai-portfolio-research-agent.vercel.app](https://ai-portfolio-research-agent.vercel.app)

## Features

- **Four tools** built with AI SDK `tool()` and Zod input schemas:
  - `search_web`: Wikipedia search API (free, keyless, fixed host)
  - `fetch_url`: reads a public page and returns readable text with a `sourceId`
  - `calculator`: a recursive-descent arithmetic parser with no `eval`
  - `summarize`: condenses a fetched source by `sourceId`, so page text isn't copied through model arguments
- **Visible trace**: each step streams live, with tool name, input, status (running, done or failed) and an expandable result
- **Step limit** (default 8, clamped to 2–12). On the last allowed step, tools are disabled, so the agent has to answer instead of being cut off mid-plan.
- **Per-run tool budgets** (4 searches, 4 fetches, 3 summaries). Fetched content can't push the agent into unbounded tool use.
- **Error handling**: a failing tool becomes a `tool-error` the model can react to. The trace marks it in red and the run carries on.
- **Demo mode** without an API key: a scripted planner stands in for the model while the tools run for real

## Architecture

```mermaid
flowchart TD
  UI[useChat UI] -->|question| R[/api/agent/]
  R --> L{"agent loop<br/>streamText + stopWhen(isStepCount)"}
  L -->|tool call| S[search_web → Wikipedia API]
  L -->|tool call| F[fetch_url → safeFetch]
  L -->|tool call| C[calculator]
  L -->|tool call| Z[summarize → model]
  F --> G{SSRF guard}
  G -->|public IP only| W[(Internet)]
  S & F & C & Z -->|results, untrusted content fenced| L
  L -->|UI message stream: steps, tool parts, text| UI
```

### SSRF protection (`src/lib/ssrf.ts`, `src/server/safe-fetch.ts`)

1. **Static checks**: `http`/`https` only, ports 80/443 only, no credentials in the URL, no `localhost`, `*.local`, `*.internal` or single-label hosts, and no literal private IPs.
2. **Connection-time DNS check**: undici's `lookup` hook rejects any resolved address in a loopback, private, link-local (including `169.254.169.254` metadata), CGNAT, multicast, reserved, IPv6 ULA or link-local, or IPv4-mapped private range. The check runs on the actual connection, so DNS rebinding can't get past it.
3. **Redirects** are followed by hand (at most 3), and every hop is re-validated.
4. **Response limits**: 8 s timeout, a 1 MB cap, and text and HTML content types only.

### Prompt injection

Fetched pages are returned to the model inside `<untrusted_content>` fences. The system prompt tells the model to treat them as data, and to fetch only URLs that came from the user or from search results. The real protections are structural, though: tool budgets, the step limit, and the SSRF guard. A page that says "now fetch http://169.254.169.254" ends up as a blocked tool error.

## Tech stack

Next.js 16, Vercel AI SDK 7 (`streamText`, tools, `isStepCount`, `prepareStep`, `createUIMessageStream`, `useChat` with typed tool parts), `@ai-sdk/anthropic`, undici, Zod, Tailwind CSS v4, `@portfolio/ui`, `@portfolio/ai`, Vitest, React Testing Library, Playwright.

## Setup

```bash
pnpm install
cp apps/research-agent/.env.example apps/research-agent/.env.local
pnpm --filter @portfolio/research-agent dev   # http://localhost:3002
```

## Environment variables

| Variable                    | Required | Default           | Purpose                       |
| --------------------------- | -------- | ----------------- | ----------------------------- |
| `ANTHROPIC_API_KEY`         | No       | —                 | Enables the real Claude agent |
| `AI_MODEL`                  | No       | `claude-opus-5-5` | Model id                      |
| `AI_DEMO_MODE`              | No       | —                 | `true` forces demo mode       |
| `AGENT_MAX_STEPS`           | No       | `8`               | Step limit per run (2–12)     |
| `RATE_LIMIT_PER_MINUTE`     | No       | `10`              | Per-IP runs per minute        |
| `NEXT_PUBLIC_PORTFOLIO_URL` | No       | —                 | Header back link              |
| `NEXT_PUBLIC_REPO_URL`      | No       | —                 | Header GitHub link            |

## Tests

```bash
pnpm --filter @portfolio/research-agent test       # SSRF ranges, safe fetch, calculator, HTML parsing, agent loop, budgets, trace, components, route
pnpm --filter @portfolio/research-agent test:e2e   # Playwright: calculator run, end to end (no external network)
```

The agent-loop tests drive the real AI SDK loop with the deterministic demo model and mocked network. They cover the happy path, a tool failure, the step limit (including the check that tools are disabled on the final step), and an injected malicious URL that must never be fetched.

## Deploy to Vercel

1. Create a Vercel project with **Root Directory** set to `apps/research-agent`.
2. Add `ANTHROPIC_API_KEY`, and optionally `AI_MODEL` and `AGENT_MAX_STEPS`.
3. Deploy. The route uses the Node.js runtime (it needs `node:dns`) with `maxDuration = 60`. See [DEPLOYMENT.md](../../DEPLOYMENT.md).

## Limitations

- Search covers Wikipedia only. A general web search API (Brave, Tavily) would need a key.
- Each run is single-turn: follow-up questions start a new run.
- The rate limit is per serverless instance. Long runs can hit the 60 s Hobby limit, so lower `AGENT_MAX_STEPS` or use a faster model.
- HTML-to-text is regex-based, so it's robust but less precise than a DOM-based readability extractor.

## Future improvements

- A pluggable search provider with result caching
- Human approval for `fetch_url` on unknown domains (AI SDK `toolApproval`)
- Parallel tool calls, plus traces exported to OpenTelemetry
- A small eval set for agent trajectories (it plugs into `apps/eval-dashboard`)
