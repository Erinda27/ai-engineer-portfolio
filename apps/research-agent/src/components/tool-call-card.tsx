import { Badge } from "@portfolio/ui";
import { AlertCircle, Calculator, CheckCircle2, FileText, Globe, Loader2, Search } from "lucide-react";

const ICONS = { search_web: Search, fetch_url: Globe, calculator: Calculator, summarize: FileText } as const;
const LABELS = {
  search_web: "Search",
  fetch_url: "Fetch page",
  calculator: "Calculator",
  summarize: "Summarize",
} as const;

export type ToolName = keyof typeof ICONS;

export interface ToolCallView {
  toolName: ToolName;
  state: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
}

/** Strip the untrusted-content fence before display; it is for the model, not the reader. */
function displayOutput(output: unknown): string {
  return JSON.stringify(
    output,
    (key, value) =>
      key === "content" && typeof value === "string"
        ? value
            .replace(/<\/?untrusted_content[^>]*>/g, "")
            .trim()
            .slice(0, 600) + (value.length > 600 ? "…" : "")
        : value,
    2,
  );
}

/** One tool invocation in the trace: what was called, with what, and what came back (or failed). */
export function ToolCallCard({ call, step }: { call: ToolCallView; step: number }) {
  const Icon = ICONS[call.toolName] ?? FileText;
  const running = call.state === "input-streaming" || call.state === "input-available";
  const failed = call.state === "output-error";

  return (
    <li className={`rounded-lg border p-3 text-sm ${failed ? "border-destructive/40 bg-destructive/5" : ""}`}>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-xs tabular-nums">Step {step}</span>
        <Icon aria-hidden className="size-4" />
        <span className="font-medium">{LABELS[call.toolName] ?? call.toolName}</span>
        <span className="ml-auto">
          {running && (
            <Badge variant="secondary">
              <Loader2 aria-hidden className="size-3 animate-spin" /> Running
            </Badge>
          )}
          {call.state === "output-available" && (
            <Badge variant="success">
              <CheckCircle2 aria-hidden className="size-3" /> Done
            </Badge>
          )}
          {failed && (
            <Badge variant="destructive">
              <AlertCircle aria-hidden className="size-3" /> Failed
            </Badge>
          )}
        </span>
      </div>
      {call.input !== undefined && (
        <pre className="bg-muted mt-2 overflow-x-auto rounded p-2 text-xs">{JSON.stringify(call.input)}</pre>
      )}
      {failed && <p className="text-destructive mt-2">{call.errorText}</p>}
      {call.state === "output-available" && (
        <details className="mt-2">
          <summary className="text-muted-foreground cursor-pointer text-xs">Result</summary>
          <pre className="bg-muted mt-1 max-h-64 overflow-auto rounded p-2 text-xs whitespace-pre-wrap">
            {displayOutput(call.output)}
          </pre>
        </details>
      )}
    </li>
  );
}
