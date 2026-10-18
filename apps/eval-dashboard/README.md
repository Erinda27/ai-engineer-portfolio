# LLM Eval Dashboard

> Run a prompt test suite against a model, score every output (exact match, contains, regex, keyword rubric, or LLM-as-judge), and track pass rate, latency and token cost across runs.

![Eval dashboard screenshot](./docs/screenshot.png)

<!-- To add the screenshot: `pnpm --filter @portfolio/eval-dashboard dev`, click "Run suite" twice
     (switch the model between runs in live mode), then save a full-page 1280px-wide screenshot as
     apps/eval-dashboard/docs/screenshot.png. -->

**Live demo:** [ai-portfolio-eval-dashboard.vercel.app](https://ai-portfolio-eval-dashboard.vercel.app)

## Features

- **Five scorers**: `exact` (normalised), `contains` (all or any), `regex`, `rubric` (weighted keyword criteria with a pass threshold), and `judge` (Claude grades 1–5 against a rubric, with the verdict validated by Zod)
- **Starter suite** of 10 cases covering every scorer. You can edit it, or paste your own suite JSON, which is validated with the same schema the server uses.
- **Model picker** (Opus 5.5, Sonnet 5.5, Haiku 5.5) for side-by-side comparisons. The judge model stays fixed, so grades are comparable between runs.
- **Metrics**: pass rate, average and p95 latency, tokens, and estimated cost (judge tokens included)
- **Charts** (Recharts): latency per case, pass rate by scorer, pass-rate trend across runs, cost per run, each with a screen-reader summary
- **Run history** in localStorage (last 25), with export and import as JSON, and stop or resume-safe partial runs
- **Demo mode**: canned answers with deliberate mistakes, plus a heuristic judge, so the charts show realistic failures

## Architecture

```mermaid
flowchart LR
  UI[Dashboard] -->|"for each case (concurrency 2)"| API[/api/run-case/]
  API --> M[Candidate model]
  M --> S{Scorer}
  S -->|exact / contains / regex / rubric| R[CaseResult]
  S -->|judge| J[Judge model → Zod-validated verdict] --> R
  R -->|latency, tokens, cost| UI
  UI --> LS[(localStorage runs)]
  UI --> C[Charts + table]
```

**Why one request per case:** a whole suite in one serverless call would eventually hit Vercel's duration limit. Running cases one at a time from the browser keeps each call short, shows progress live, and lets one failing case fail on its own without aborting the run.

**Why localStorage:** Vercel's filesystem is ephemeral, and a database is overkill for a personal eval tool. `RunStore` is a two-method interface (`load`, `save`), so swapping in Postgres or KV is a small change.

## Suite format

```jsonc
{
  "id": "my-suite",
  "name": "My suite",
  "cases": [
    { "id": "capital", "prompt": "Capital of Japan? City only.", "scorer": { "type": "exact", "expected": "Tokyo" } },
    {
      "id": "tone",
      "prompt": "Apologise for a late delivery.",
      "scorer": { "type": "judge", "rubric": "Polite, specific, under 80 words.", "passThreshold": 4 },
    },
  ],
}
```

You can have up to 50 cases. Case ids must be unique. Regex patterns are limited to 200 characters and run against at most 5 KB of output.

## Tech stack

Next.js 16, Vercel AI SDK 7 (`generateText`), `@ai-sdk/anthropic`, Zod 4, Recharts 3, Tailwind CSS v4, `@portfolio/ui`, `@portfolio/ai`, Vitest, React Testing Library, Playwright.

## Setup

```bash
pnpm install
cp apps/eval-dashboard/.env.example apps/eval-dashboard/.env.local
pnpm --filter @portfolio/eval-dashboard dev   # http://localhost:3004
```

## Environment variables

| Variable                    | Required | Default           | Purpose                           |
| --------------------------- | -------- | ----------------- | --------------------------------- |
| `ANTHROPIC_API_KEY`         | No       | —                 | Enables real model runs           |
| `AI_MODEL`                  | No       | `claude-opus-5-5` | Default candidate model           |
| `JUDGE_MODEL`               | No       | `AI_MODEL`        | Model used for LLM-as-judge       |
| `AI_DEMO_MODE`              | No       | —                 | `true` forces demo mode           |
| `RATE_LIMIT_PER_MINUTE`     | No       | `60`              | Per-IP case executions per minute |
| `NEXT_PUBLIC_PORTFOLIO_URL` | No       | —                 | Header back link                  |
| `NEXT_PUBLIC_REPO_URL`      | No       | —                 | Header GitHub link                |

## Tests

```bash
pnpm --filter @portfolio/eval-dashboard test       # scorers, metrics/percentiles, storage, suite schema, runner concurrency/abort, case runner, route, UI
pnpm --filter @portfolio/eval-dashboard test:e2e   # Playwright: run starter suite → summary, charts, table
```

## Deploy to Vercel

1. Create a Vercel project with **Root Directory** set to `apps/eval-dashboard`.
2. Add `ANTHROPIC_API_KEY` (and optionally `AI_MODEL` and `JUDGE_MODEL`).
3. Deploy. See [DEPLOYMENT.md](../../DEPLOYMENT.md).

## Limitations

- Costs are estimates based on list prices in `packages/ai/src/cost.ts`, so update them if pricing changes. In demo mode, token counts are approximations (about 4 characters per token).
- History is per browser. Use export and import to move or share runs.
- The keyword rubric is a cheap proxy for quality. Use the `judge` scorer for nuanced criteria.
- A public deployment spends your API credits, so keep the rate limit conservative or protect the deployment with Vercel Authentication.

## Future improvements

- Multiple samples per case, with variance and confidence intervals
- Diff view between two runs (regressions highlighted)
- A CLI runner for CI, so suites can gate pull requests
- Optional Postgres storage for team-shared history
