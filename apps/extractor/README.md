# Structured Extractor

> Paste an invoice, résumé or email and get JSON that is guaranteed to match a Zod schema. If the model's output fails validation, the exact errors are fed back and it retries.

![Extractor screenshot](./docs/screenshot.png)

<!-- To add the screenshot: `pnpm --filter @portfolio/extractor dev`, choose "Invoice",
     click "Load invoice sample", click "Extract Invoice", open the validation log, then save
     a 1280×800 screenshot as apps/extractor/docs/screenshot.png. -->

**Live demo:** [ai-portfolio-extractor.vercel.app](https://ai-portfolio-extractor.vercel.app)

## Features

- **Three schemas** (`src/lib/schemas.ts`): invoice, résumé and email, each with nullable optional fields, ISO dates, enums and currency codes
- **Cross-field validation**: the invoice rule `subtotal + tax = total` is a Zod refinement that JSON Schema can't express. That's the reason for the retry loop.
- **Validation-feedback retries** (shared `generateValidatedJson` in `packages/ai`): parse JSON, validate with Zod, and if either fails, send the model `path: message` errors and ask again (3 attempts by default)
- **Visible validation log** showing each attempt and its errors
- **Copy to clipboard** and **download as `.json`**
- **Samples** for every schema, a character counter, and empty, loading and error states
- **Demo mode** without a key: rule-based extractors go through the same validation pipeline

## Architecture

```mermaid
flowchart LR
  T[Pasted text] --> R[/api/extract/]
  R --> G["generateValidatedJson<br/>(packages/ai)"]
  G -->|instructions + JSON Schema + fenced input| M[Claude / demo heuristics]
  M --> P{extractJson + zod.safeParse}
  P -- valid --> OK[200: data + attempts + usage]
  P -- invalid --> F[append errors as feedback] --> M
  P -- still invalid after 3 attempts --> E[422: attempts + errors]
```

The Zod schema is the single source of truth. It produces the JSON Schema in the prompt (`z.toJSONSchema`), runs the validation, and types the TypeScript result.

## Tech stack

Next.js 16, Vercel AI SDK 7 (`generateText`), `@ai-sdk/anthropic`, Zod 4, Tailwind CSS v4, `@portfolio/ui`, `@portfolio/ai`, Vitest, React Testing Library, Playwright.

## Setup

```bash
pnpm install
cp apps/extractor/.env.example apps/extractor/.env.local
pnpm --filter @portfolio/extractor dev   # http://localhost:3003
```

## Environment variables

| Variable                    | Required | Default           | Purpose                    |
| --------------------------- | -------- | ----------------- | -------------------------- |
| `ANTHROPIC_API_KEY`         | No       | —                 | Enables Claude extraction  |
| `AI_MODEL`                  | No       | `claude-opus-5-5` | Model id                   |
| `AI_DEMO_MODE`              | No       | —                 | `true` forces demo mode    |
| `RATE_LIMIT_PER_MINUTE`     | No       | `15`              | Per-IP requests per minute |
| `NEXT_PUBLIC_PORTFOLIO_URL` | No       | —                 | Header back link           |
| `NEXT_PUBLIC_REPO_URL`      | No       | —                 | Header GitHub link         |

## Tests

```bash
pnpm --filter @portfolio/extractor test       # schema rules, demo heuristics, API route, UI flow
pnpm --filter @portfolio/ai test              # the shared retry loop (valid first try, fixes after feedback, gives up)
pnpm --filter @portfolio/extractor test:e2e   # Playwright: sample → extract → JSON → download
```

## Deploy to Vercel

1. Create a Vercel project with **Root Directory** set to `apps/extractor`.
2. Add `ANTHROPIC_API_KEY` (and optionally `AI_MODEL`).
3. Deploy. See [DEPLOYMENT.md](../../DEPLOYMENT.md).

## Edge cases handled

- Empty or whitespace input: rejected in the browser and on the server (400)
- Input over 20,000 characters: blocked in the UI, 413 from the server
- Malformed model output (prose, code fences, truncated JSON): tolerant extraction first, then validation feedback
- Output that never validates: 422 with the full attempt log, never a 500
- Timeouts: 50 s budget with `withTimeout`, plus the request's own abort signal
- Prompt injection inside the pasted text: the input is fenced as untrusted, and the output must still pass the schema

## Limitations

- Demo heuristics are tuned to the bundled samples and similar layouts. They aren't a general parser.
- Each extraction is a single non-streamed request. For very large documents, use chunked extraction and merge the results.
- The rate limit is per serverless instance.

## Future improvements

- A custom schema editor (paste JSON Schema, or build fields in the UI)
- Batch mode for CSV export of many documents
- Field-level confidence and source-span highlighting
- PDF input using the same upload pipeline as `apps/rag-chat`
