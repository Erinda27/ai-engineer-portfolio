import { getAIConfig } from "@portfolio/ai/server";
import { Alert, AppShell } from "@portfolio/ui";
import { RagApp } from "@/components/rag-app";

// Read env at request time so toggling the key on Vercel takes effect without a rebuild.
export const dynamic = "force-dynamic";

export default function Page() {
  const config = getAIConfig();
  return (
    <AppShell
      title="RAG Document Q&A"
      tagline="Upload a document, ask a question, and get a streamed answer that cites the passages it used."
      mode={config.mode}
      repoUrl={process.env.NEXT_PUBLIC_REPO_URL}
      portfolioUrl={process.env.NEXT_PUBLIC_PORTFOLIO_URL}
    >
      {config.mode === "demo" && (
        <Alert variant="warning" title="Demo mode" className="mb-6">
          {config.reason} Retrieval is real; answers are extractive quotes from the retrieved passages.
        </Alert>
      )}
      <RagApp />
    </AppShell>
  );
}
