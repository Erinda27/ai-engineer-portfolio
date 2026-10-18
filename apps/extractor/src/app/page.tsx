import { getAIConfig } from "@portfolio/ai/server";
import { Alert, AppShell } from "@portfolio/ui";
import { ExtractorApp } from "@/components/extractor-app";

export const dynamic = "force-dynamic";

export default function Page() {
  const config = getAIConfig();
  return (
    <AppShell
      title="Structured Extractor"
      tagline="Paste unstructured text and get JSON that is guaranteed to match a Zod schema, with automatic retries when it doesn't."
      mode={config.mode}
      repoUrl={process.env.NEXT_PUBLIC_REPO_URL}
      portfolioUrl={process.env.NEXT_PUBLIC_PORTFOLIO_URL}
    >
      {config.mode === "demo" && (
        <Alert variant="warning" title="Demo mode" className="mb-6">
          {config.reason} Rule-based extractors stand in for the model; their output goes through the same Zod
          validation and retry loop.
        </Alert>
      )}
      <ExtractorApp />
    </AppShell>
  );
}
