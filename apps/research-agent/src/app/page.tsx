import { getAIConfig } from "@portfolio/ai/server";
import { Alert, AppShell } from "@portfolio/ui";
import { AgentApp } from "@/components/agent-app";

export const dynamic = "force-dynamic";

export default function Page() {
  const config = getAIConfig();
  return (
    <AppShell
      title="Research Agent"
      tagline="An agent that searches, reads pages, calculates and summarises, and shows every tool call it makes."
      mode={config.mode}
      repoUrl={process.env.NEXT_PUBLIC_REPO_URL}
      portfolioUrl={process.env.NEXT_PUBLIC_PORTFOLIO_URL}
    >
      {config.mode === "demo" && (
        <Alert variant="warning" title="Demo mode" className="mb-6">
          {config.reason} A scripted planner stands in for the model. The tools (Wikipedia search, page fetch,
          calculator) run for real.
        </Alert>
      )}
      <AgentApp />
    </AppShell>
  );
}
