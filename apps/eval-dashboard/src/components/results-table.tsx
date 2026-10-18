import { formatUsd } from "@portfolio/ai";
import { Badge } from "@portfolio/ui";
import type { CaseResult } from "@/lib/types";

export function ResultsTable({ results }: { results: CaseResult[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Per-case results</caption>
        <thead className="bg-muted text-muted-foreground text-xs uppercase">
          <tr>
            <th scope="col" className="px-3 py-2">
              Case
            </th>
            <th scope="col" className="px-3 py-2">
              Scorer
            </th>
            <th scope="col" className="px-3 py-2">
              Result
            </th>
            <th scope="col" className="px-3 py-2 text-right">
              Score
            </th>
            <th scope="col" className="px-3 py-2 text-right">
              Latency
            </th>
            <th scope="col" className="px-3 py-2 text-right">
              Tokens
            </th>
            <th scope="col" className="px-3 py-2 text-right">
              Est. cost
            </th>
            <th scope="col" className="px-3 py-2">
              Details
            </th>
          </tr>
        </thead>
        <tbody>
          {results.map((r) => (
            <tr key={r.caseId} className="border-t align-top">
              <th scope="row" className="px-3 py-2 font-mono text-xs font-normal">
                {r.caseId}
              </th>
              <td className="px-3 py-2">{r.scorer}</td>
              <td className="px-3 py-2">
                {r.error ? (
                  <Badge variant="warning">Error</Badge>
                ) : (
                  <Badge variant={r.passed ? "success" : "destructive"}>{r.passed ? "Pass" : "Fail"}</Badge>
                )}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">{r.score.toFixed(2)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{r.latencyMs} ms</td>
              <td className="px-3 py-2 text-right tabular-nums">{r.inputTokens + r.outputTokens}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatUsd(r.costUsd)}</td>
              <td className="max-w-md px-3 py-2">
                <p className="text-muted-foreground text-xs">{r.error ?? r.detail}</p>
                {r.output && (
                  <details>
                    <summary className="cursor-pointer text-xs">Output</summary>
                    <pre className="bg-muted mt-1 rounded p-2 text-xs whitespace-pre-wrap">{r.output}</pre>
                  </details>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
