# RAG Document Q&A

> Upload PDFs or text files, ask questions, and get streamed answers that cite the exact passages they came from.

![RAG chat screenshot](./docs/screenshot.png)

<!-- To add the screenshot: `pnpm --filter @portfolio/rag-chat dev`, click "Load sample policy document",
     ask "How much is the home office stipend?", click a citation chip, then save a 1280×800
     screenshot as apps/rag-chat/docs/screenshot.png. A GIF of the streaming answer works even better. -->

**Live demo:** [ai-portfolio-rag-chat.vercel.app](https://ai-portfolio-rag-chat.vercel.app)

## Features

- **Upload** PDF, `.txt` and `.md` files (drag and drop or file picker). A sample policy document is included, so the demo works with one click.
- **Chunking** that respects paragraph and sentence boundaries, with overlap between chunks
- **Hybrid retrieval**: BM25 combined with cosine similarity over feature-hashed term and trigram vectors. It runs in the browser and needs no embedding API or vector database.
- **Streaming answers** through the AI SDK UI message stream. Retrieved passages arrive first as a typed `data-sources` part.
- **Clickable citations**: `[n]` markers become buttons that reveal the source passage
- **Demo mode** without an API key. Retrieval is still real, and answers are extractive quotes with citations, clearly labelled as demo output.
- Loading, empty and error states, plus a stop-generation button

## Architecture

```mermaid
sequenceDiagram
  participant B as Browser
  participant I as /api/ingest
  participant C as /api/chat
  participant M as Claude (or demo model)
  B->>I: multipart upload (≤4 MB)
  I-->>B: extracted text (validated, capped)
  Note over B: chunk + build hybrid index in memory
  B->>B: retrieve top-5 passages for the question
  B->>C: messages + passages (≤96 KB JSON)
  C-->>B: data-sources part
  C->>M: system rules + fenced passages + question
  M-->>C: token stream
  C-->>B: streamed answer with [n] citations
```

**Why retrieval runs client-side:** Vercel functions are stateless and short-lived. Keeping the index in the browser means the server never stores user documents, nothing breaks when requests land on different instances, and the demo costs nothing to host. `Retriever` is an interface (`src/lib/retrieval.ts`), so you can swap in a pgvector or embedding-API backend without touching the UI.

**Prompt-injection defence:** passages are wrapped in `<untrusted_content>` blocks, and any attempt inside a passage to close the block is neutralised. The system prompt tells the model to treat that content as data only. The server rebuilds the prompt from text parts alone, so clients can't inject fake tool results or system messages.

## Tech stack

Next.js 16 (App Router, Node runtime routes), Vercel AI SDK 7 (`streamText`, `createUIMessageStream`, `useChat`), `@ai-sdk/anthropic`, unpdf (serverless PDF.js), Zod, Tailwind CSS v4, shared `@portfolio/ui` and `@portfolio/ai` packages, Vitest, React Testing Library, Playwright.

## Setup

```bash
pnpm install                                         # from the repo root
cp apps/rag-chat/.env.example apps/rag-chat/.env.local
pnpm --filter @portfolio/rag-chat dev                # http://localhost:3001
```

Without `ANTHROPIC_API_KEY` the app starts in demo mode.

## Environment variables

| Variable                    | Required | Default           | Purpose                                         |
| --------------------------- | -------- | ----------------- | ----------------------------------------------- |
| `ANTHROPIC_API_KEY`         | No       | —                 | Enables live answers from Claude                |
| `AI_MODEL`                  | No       | `claude-opus-5-5` | Any Anthropic model id, e.g. `claude-haiku-5-5` |
| `AI_DEMO_MODE`              | No       | —                 | `true` forces demo mode even when a key is set  |
| `RATE_LIMIT_PER_MINUTE`     | No       | `20`              | Per-IP chat limit; uploads get half             |
| `NEXT_PUBLIC_PORTFOLIO_URL` | No       | —                 | Back link in the header                         |
| `NEXT_PUBLIC_REPO_URL`      | No       | —                 | GitHub icon link in the header                  |

## Tests

```bash
pnpm --filter @portfolio/rag-chat test       # chunking, retrieval ranking, prompt fencing, validation, API routes, components
pnpm --filter @portfolio/rag-chat test:e2e   # Playwright: sample doc → question → cited answer; real PDF upload
```

All LLM calls in tests go to the deterministic demo model, so tests are free and repeatable.

## Deploy to Vercel

1. Create a Vercel project from this repo and set **Root Directory** to `apps/rag-chat`.
2. Add `ANTHROPIC_API_KEY`, and optionally `AI_MODEL` and `RATE_LIMIT_PER_MINUTE`, under Settings → Environment Variables.
3. Deploy. See [DEPLOYMENT.md](../../DEPLOYMENT.md).

## Safety and limits

| Concern                   | Handling                                                                                        |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| File type spoofing        | Extension allow-list, then byte sniffing (`%PDF-` header, strict UTF-8, no NUL bytes)           |
| Upload size               | 4 MB, under Vercel's 4.5 MB request body limit; checked in the browser and on the server        |
| Very long documents       | Text capped at 400k characters, with a visible "truncated" badge (never silent)                 |
| Scanned or encrypted PDFs | Friendly 422 error explaining that OCR isn't supported                                          |
| Abuse                     | Per-IP sliding-window rate limit, 96 KB chat body cap, 2,000-character question cap, 5 docs max |
| Timeouts                  | `maxDuration = 60`, a 45 s model abort signal, and a client-side Stop button                    |
| Missing or invalid key    | Demo mode with a banner; a key rejected upstream gets a clear message instead of a crash        |
| Privacy                   | Documents are never stored or logged on the server; errors log only an error class              |

## Limitations

- The index lives in browser memory, so refreshing the page clears your documents.
- Lexical and hashed vectors are weaker than learned embeddings for paraphrased questions.
- The rate limit is per serverless instance, not global.
- Only the newest question drives retrieval, so follow-ups like "what about Paris?" retrieve less well.

## Future improvements

- An optional embeddings backend (Voyage AI) with pgvector on Neon for persistent collections
- Query rewriting for follow-up questions
- Anthropic's native citations feature for character-level spans
- IndexedDB persistence and OCR for scanned PDFs
