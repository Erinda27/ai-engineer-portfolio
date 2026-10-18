import { getAIConfig } from "@portfolio/ai/server";
import { Alert, AppShell } from "@portfolio/ui";
import { EvalApp } from "@/components/eval-app";
import { MODEL_OPTIONS, type ModelOption } from "@/lib/suite";

export const dynamic = "force-dynamic";

export default function Page() {
  const config = getAIConfig();
  const defaultModel = (MODEL_OPTIONS as readonly string[]).includes(config.modelId)
    ? (config.modelId as ModelOption)
    : MODEL_OPTIONS[0];
  return (
    <AppShell
      title="LLM Eval Dashboard"
      tagline="Run a prompt test suite against a model, score every output, and compare pass rate, latency and cost across runs."
      mode={config.mode}
      repoUrl={process.env.NEXT_PUBLIC_REPO_URL}
      portfolioUrl={process.env.NEXT_PUBLIC_PORTFOLIO_URL}
    >
      {config.mode === "demo" && (
        <Alert variant="warning" title="Demo mode" className="mb-6">
          {config.reason} A canned demo model answers (with a couple of deliberate mistakes) and a heuristic stands in
          for the LLM judge. Costs are estimated at the selected model&apos;s prices.
        </Alert>
      )}
      <EvalApp mode={config.mode} defaultModel={defaultModel} />
    </AppShell>
  );
}
