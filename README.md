# Erinda Simakaj: AI Engineer Portfolio

[![CI](https://github.com/Erinda27/ai-engineer-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/Erinda27/ai-engineer-portfolio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> Production-minded AI applications: retrieval, agents, structured outputs and evaluation. Every one is tested, deployed and built to fail safely.

**Author:** Erinda Simakaj · **GitHub:** [@Erinda27](https://github.com/Erinda27) · **Portfolio site:** [ai-portfolio-site-tau.vercel.app](https://ai-portfolio-site-tau.vercel.app)

![Portfolio site screenshot](apps/portfolio/docs/screenshot.png)

## Projects

| Project                  | What it shows                                                 | Key tech                                                    | Live demo                                              | Code                                         |
| ------------------------ | ------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------- |
| **Portfolio site**       | Fast, accessible, SEO-ready landing page                      | Next.js 16, Tailwind v4, OG images                          | [Live](https://ai-portfolio-site-tau.vercel.app)       | [`apps/portfolio`](apps/portfolio)           |
| **RAG Document Q&A**     | Upload PDFs and get streamed answers with clickable citations | Hybrid BM25 + vector retrieval, AI SDK streaming, unpdf     | [Live](https://ai-portfolio-rag-chat.vercel.app)       | [`apps/rag-chat`](apps/rag-chat)             |
| **Research Agent**       | Tool-using agent with a live step-by-step trace               | AI SDK tools, step limits, SSRF-safe fetch, safe calculator | [Live](https://ai-portfolio-research-agent.vercel.app) | [`apps/research-agent`](apps/research-agent) |
| **Structured Extractor** | Invoices, résumés and emails to schema-valid JSON             | Zod schemas, validation-feedback retries                    | [Live](https://ai-portfolio-extractor.vercel.app)      | [`apps/extractor`](apps/extractor)           |
| **LLM Eval Dashboard**   | Pass rate, latency and cost across prompt-suite runs          | 5 scorers incl. LLM-as-judge, Recharts                      | [Live](https://ai-portfolio-eval-dashboard.vercel.app) | [`apps/eval-dashboard`](apps/eval-dashboard) |

> **Access:** the live demos are currently protected with Vercel Authentication (owner-only). To share them with recruiters, set Deployment Protection to "Standard Protection" in each Vercel project (see [DEPLOYMENT.md](DEPLOYMENT.md#7-deployment-protection)).

Every demo works **without an API key**: it switches to a clearly labelled demo mode, which keeps the demos free to host and lets the tests run deterministically.

## Technical highlights

- **Safety engineering:** SSRF protection pinned to the actual connection, which defeats DNS rebinding ([`ssrf.ts`](apps/research-agent/src/lib/ssrf.ts), [`safe-fetch.ts`](apps/research-agent/src/server/safe-fetch.ts)). Prompt-injection fencing for untrusted content ([`untrusted.ts`](packages/ai/src/untrusted.ts)). Upload byte-sniffing, rate limiting, body caps.
- **Reliability patterns:** validation-feedback retries ([`structured.ts`](packages/ai/src/structured.ts)), friendly error mapping that never leaks provider messages ([`errors.ts`](packages/ai/src/errors.ts)), timeouts with real cancellation, and agent step limits with tools disabled on the final step.
- **Testing:** 200+ unit, component and API tests plus a Playwright smoke test per app. All model calls go through a deterministic mock that implements the real AI SDK model interface.
- **Architecture:** shared packages instead of copy-paste, stateless serverless routes, and client-side retrieval so no user documents are stored.

## Architecture

```mermaid
flowchart TB
  subgraph apps["apps/ (one Vercel project each)"]
    P[portfolio]
    R[rag-chat]
    A[research-agent]
    E[extractor]
    V[eval-dashboard]
  end
  subgraph packages["packages/"]
    UI["ui: shadcn-style components + theme"]
    AI["ai: model resolver, demo model, retries, rate limit, safety"]
    CFG["config: tsconfig, ESLint, Vitest"]
  end
  apps --> UI
  R & A & E & V --> AI
  apps --> CFG
  AI -->|ANTHROPIC_API_KEY set| Claude[(Claude via Vercel AI SDK)]
  AI -->|no key| Demo[(Deterministic demo model)]
```

**Philosophy**

1. **Fail safely and visibly.** A missing key gives you demo mode, not a crash. Bad model output triggers a retry with the specific errors, and if that still fails you get a 422 with the attempt log. A failing tool becomes a trace entry, not a 500.
2. **Treat model input as untrusted.** Retrieved documents, fetched pages and pasted text are fenced and labelled as data. Tool power is bounded by budgets and step limits, not by trusting the prompt.
3. **Make it testable.** The demo model implements the AI SDK `LanguageModelV4` interface, so tests drive the real streaming, tool-loop and structured-output code paths for free.
4. **Keep it boring to deploy.** Each app is a standard Next.js project. Set the Root Directory and an environment variable, then deploy.

## Tech stack

TypeScript (strict) · Next.js 16 App Router · React 19 · Vercel AI SDK 7 · Anthropic Claude (`@ai-sdk/anthropic`) · Zod 4 · Tailwind CSS v4 · shadcn-style components · Recharts · unpdf · undici · Vitest · React Testing Library · Playwright · pnpm workspaces · GitHub Actions · Vercel

## Run everything locally

Requirements: Node.js ≥ 20.9 (22 recommended) and pnpm 10.

```bash
pnpm install
pnpm dev            # starts all five apps
```

| App            | URL                   |
| -------------- | --------------------- |
| portfolio      | http://localhost:3000 |
| rag-chat       | http://localhost:3001 |
| research-agent | http://localhost:3002 |
| extractor      | http://localhost:3003 |
| eval-dashboard | http://localhost:3004 |

To use Claude, copy `apps/<app>/.env.example` to `apps/<app>/.env.local` and set `ANTHROPIC_API_KEY`. Without it, every app runs in demo mode.

```bash
pnpm lint           # ESLint across the monorepo
pnpm typecheck      # tsc --noEmit everywhere
pnpm test           # Vitest unit + component tests (no network, no API calls)
pnpm build          # production build of every app
pnpm test:e2e       # Playwright smoke tests (run `pnpm build` first in CI mode)
```

Run a single app with `pnpm --filter @portfolio/rag-chat dev` (or `test`, `build` and so on).

## Repository layout

```
apps/
  portfolio/        landing site
  rag-chat/         document Q&A
  research-agent/   tool-using agent
  extractor/        structured extraction
  eval-dashboard/   LLM evaluation
packages/
  ai/               shared LLM utilities (server + client-safe entry points)
  ui/               shared components and Tailwind theme
  config/           shared tsconfig, ESLint, Vitest
.github/workflows/ci.yml   lint, typecheck, unit tests, build, Playwright
DEPLOYMENT.md              step-by-step Vercel guide
```

## Deployment

Each app is a separate Vercel project pointing at this repo, with its **Root Directory** set to `apps/<name>`. See [DEPLOYMENT.md](DEPLOYMENT.md).

## License

[MIT](LICENSE)
