# Portfolio site

> A fast, accessible landing page that presents me as an AI engineer and links to every live demo in this monorepo.

![Portfolio screenshot](./docs/screenshot.png)

<!-- To add the screenshot: run `pnpm dev`, open http://localhost:3000, take a full-width
     screenshot (1280×800 works well), save it as apps/portfolio/docs/screenshot.png. -->

**Live demo:** [ai-portfolio-site-tau.vercel.app](https://ai-portfolio-site-tau.vercel.app)

## Features

- Hero, about, project gallery, skills and contact sections, all edited in one file ([`src/content/site.ts`](./src/content/site.ts))
- Project cards link to each live demo and its source folder. Demo URLs come from env vars, so you don't need to change any code after deploying.
- Dark/light mode that follows the OS setting, with a toggle (next-themes, class strategy, no flash)
- SEO: Metadata API, canonical URL, generated Open Graph image (`opengraph-image.tsx`), `sitemap.xml`, `robots.txt`, JSON-LD `Person`
- Accessibility: skip link, semantic landmarks and headings, visible focus rings, accessible names on icon links, reduced-motion support
- Fully static: every route is prerendered at build time

## Architecture

```mermaid
flowchart LR
  content[src/content/site.ts] --> page[app/page.tsx]
  env[NEXT_PUBLIC_* env vars] --> content
  ui["@portfolio/ui components + theme"] --> page
  page --> static[(Static HTML on Vercel CDN)]
  og[opengraph-image.tsx] --> static
```

The site is a single statically rendered page. The shared design tokens and components come from `packages/ui`, so the portfolio and the four demos look like one product.

## Tech stack

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, shadcn-style components (`@portfolio/ui`), next-themes, Vitest, React Testing Library, Playwright.

## Setup

```bash
# from the repo root
pnpm install
cp apps/portfolio/.env.example apps/portfolio/.env.local   # optional
pnpm --filter @portfolio/site dev                          # http://localhost:3000
```

Then edit `src/content/site.ts` and replace every placeholder (`Your Name`, email, links, summary).

## Environment variables

| Variable                         | Required | Purpose                                    |
| -------------------------------- | -------- | ------------------------------------------ |
| `NEXT_PUBLIC_SITE_URL`           | No       | Canonical URL for metadata, sitemap and OG |
| `NEXT_PUBLIC_REPO_URL`           | No       | GitHub repo used by the "Source" buttons   |
| `NEXT_PUBLIC_RAG_CHAT_URL`       | No       | Live URL of the RAG demo                   |
| `NEXT_PUBLIC_RESEARCH_AGENT_URL` | No       | Live URL of the agent demo                 |
| `NEXT_PUBLIC_EXTRACTOR_URL`      | No       | Live URL of the extractor demo             |
| `NEXT_PUBLIC_EVAL_DASHBOARD_URL` | No       | Live URL of the eval dashboard             |

`NEXT_PUBLIC_*` values are inlined at build time, so redeploy after you change them.

## Tests

```bash
pnpm --filter @portfolio/site test       # unit + component tests (Vitest + RTL)
pnpm --filter @portfolio/site test:e2e   # Playwright smoke test (starts the dev server)
```

## Deploy to Vercel

1. Import the repo in Vercel and set **Root Directory** to `apps/portfolio`. The framework (Next.js) is detected automatically.
2. Add the environment variables above, then click Deploy.
3. Once the demos are live, fill in their `NEXT_PUBLIC_*_URL` values and redeploy.

See [DEPLOYMENT.md](../../DEPLOYMENT.md) for the full walkthrough.

## Limitations

- Content is in a TypeScript file rather than a CMS. That's deliberate: it's simple and type-checked.
- "Source" links only work for visitors if the GitHub repository is public.

## Future improvements

- A blog or case-study pages written in MDX
- Vercel Web Analytics
- A per-project OG image
