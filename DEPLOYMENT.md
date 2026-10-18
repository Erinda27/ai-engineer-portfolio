# Deploying to Vercel

Each app is its own Vercel project. All five projects point at the same GitHub repository and differ only in their **Root Directory**. Vercel detects pnpm from `pnpm-lock.yaml` and installs the whole workspace, so the shared `packages/*` are available to every app.

## 1. Before you start

- A Vercel account connected to GitHub (Hobby is fine)
- An Anthropic API key from [console.anthropic.com](https://console.anthropic.com) (optional: without one, the apps run in demo mode)
- This repository pushed to GitHub. A private repo works: grant the Vercel GitHub app access to it.

## 2. Create one project per app

Repeat for each row:

| Vercel project name (suggested) | Root Directory        |
| ------------------------------- | --------------------- |
| `your-name-portfolio`           | `apps/portfolio`      |
| `your-name-rag-chat`            | `apps/rag-chat`       |
| `your-name-research-agent`      | `apps/research-agent` |
| `your-name-extractor`           | `apps/extractor`      |
| `your-name-eval-dashboard`      | `apps/eval-dashboard` |

1. Vercel dashboard → **Add New… → Project** → import the repository.
2. **Root Directory** → **Edit** → select the app folder from the table.
3. Framework Preset: **Next.js** (auto-detected). Leave the build, install and output commands at their defaults.
4. Under **Environment Variables**, add the variables from step 3.
5. Click **Deploy**.

> Leave **"Include files outside of the Root Directory in the Build Step"** enabled (the default). The apps import `packages/*`.

### Or use the CLI

```bash
npm i -g vercel
vercel login
# from the repo root, once per app:
vercel link --project your-name-rag-chat     # create or link the project
# then set Root Directory in Project Settings → Build & Deployment → Root Directory = apps/rag-chat
vercel env add ANTHROPIC_API_KEY production
vercel deploy --prod
```

## 3. Environment variables

| App            | Variables                                                                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| portfolio      | `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_REPO_URL`, `NEXT_PUBLIC_RAG_CHAT_URL`, `NEXT_PUBLIC_RESEARCH_AGENT_URL`, `NEXT_PUBLIC_EXTRACTOR_URL`, `NEXT_PUBLIC_EVAL_DASHBOARD_URL` |
| rag-chat       | `ANTHROPIC_API_KEY`, `AI_MODEL`, `RATE_LIMIT_PER_MINUTE`, `NEXT_PUBLIC_PORTFOLIO_URL`, `NEXT_PUBLIC_REPO_URL`                                                               |
| research-agent | `ANTHROPIC_API_KEY`, `AI_MODEL`, `AGENT_MAX_STEPS`, `RATE_LIMIT_PER_MINUTE`, `NEXT_PUBLIC_PORTFOLIO_URL`, `NEXT_PUBLIC_REPO_URL`                                            |
| extractor      | `ANTHROPIC_API_KEY`, `AI_MODEL`, `RATE_LIMIT_PER_MINUTE`, `NEXT_PUBLIC_PORTFOLIO_URL`, `NEXT_PUBLIC_REPO_URL`                                                               |
| eval-dashboard | `ANTHROPIC_API_KEY`, `AI_MODEL`, `JUDGE_MODEL`, `RATE_LIMIT_PER_MINUTE`, `NEXT_PUBLIC_PORTFOLIO_URL`, `NEXT_PUBLIC_REPO_URL`                                                |

Every variable is documented in the app's `.env.example`. Notes:

- **Never** prefix the API key with `NEXT_PUBLIC_`. That would ship it to browsers.
- Cost control for public demos: set `AI_MODEL=claude-haiku-5-5` (much cheaper) and keep the rate limits low, or add a monthly spend limit in the Anthropic Console.
- `NEXT_PUBLIC_*` values are baked in at build time, so redeploy after you change them.
- To keep a preview deployment free, set `AI_DEMO_MODE=true` for the Preview environment only.

## 4. Vercel limits to know

| Limit                              | How the apps handle it                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Request body 4.5 MB                | Uploads are capped at 4 MB and JSON bodies at 32–96 KB                                                       |
| Function duration (Hobby max 60 s) | `maxDuration = 60`. Responses stream; the eval dashboard runs one case per request; the agent caps its steps |
| Stateless, ephemeral instances     | No server-side state: RAG indexes in the browser, eval history lives in localStorage                         |
| Per-instance memory                | Rate limits are per instance (documented). Use Upstash or Vercel KV for global limits                        |

All API routes use the **Node.js runtime**: the agent needs `node:dns`, and unpdf and the AI SDK work best there.

## 5. After the first deploy: checklist

- [ ] Copy each production URL (e.g. `https://your-name-rag-chat.vercel.app`).
- [ ] In the **portfolio** project, set `NEXT_PUBLIC_RAG_CHAT_URL`, `NEXT_PUBLIC_RESEARCH_AGENT_URL`, `NEXT_PUBLIC_EXTRACTOR_URL`, `NEXT_PUBLIC_EVAL_DASHBOARD_URL` and `NEXT_PUBLIC_SITE_URL`, then redeploy.
- [ ] In each demo project, set `NEXT_PUBLIC_PORTFOLIO_URL` (and `NEXT_PUBLIC_REPO_URL` if the repo is public), then redeploy.
- [ ] Replace `_coming soon_` in the root `README.md` table and in each `apps/*/README.md` "Live demo" line.
- [ ] Add screenshots: each app README has a comment explaining how. Save them as `apps/<app>/docs/screenshot.png`.
- [ ] Replace placeholders: `Your Name`, email and links in `apps/portfolio/src/content/site.ts`, the root README header, and `LICENSE`.
- [ ] Open each demo and run the sample flow. Check that the header badge says **Live** (green) and not **Demo mode**.
- [ ] Optional: add a custom domain to the portfolio project.

## 6. Troubleshooting

- **"Module not found: @portfolio/ui"**: the Root Directory is wrong, or "Include files outside of the Root Directory" is disabled.
- **Badge still says Demo mode**: the key is missing from that environment (Production vs Preview), or it doesn't start with `sk-ant-`. Redeploy after adding it.
- **429 errors while testing**: you hit the per-IP rate limit. Raise `RATE_LIMIT_PER_MINUTE`.
- **Function timeout in the agent**: lower `AGENT_MAX_STEPS` or use `AI_MODEL=claude-haiku-5-5`.

## 7. Deployment protection

The projects currently use **Vercel Authentication for all deployments** (`ssoProtection.deploymentType = "all"`), so only you, logged in to Vercel, can open the production URLs. Visitors are redirected to a Vercel login.

To make the demos public for recruiters while keeping previews private:

- Dashboard: Project → Settings → Deployment Protection → Vercel Authentication → **Standard Protection**, or
- CLI, once per project:

```bash
echo '{"ssoProtection":{"deploymentType":"all_except_custom_domains"}}' > sso.json
vercel api /v9/projects/ai-portfolio-rag-chat -X PATCH --input sso.json
```
