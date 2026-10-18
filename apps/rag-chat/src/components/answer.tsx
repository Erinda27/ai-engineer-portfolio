"use client";

import { Fragment, useState } from "react";
import type { SourcesData } from "@/lib/prompt";

/**
 * Render answer text, turning [n] markers into buttons that reveal the cited
 * passage. Plain-text rendering (no HTML injection from model output).
 */
export function Answer({ text, sources }: { text: string; sources?: SourcesData }) {
  const [open, setOpen] = useState<number | null>(null);
  const byN = new Map(sources?.passages.map((p) => [p.n, p]));
  const parts = text.split(/(\[\d+\])/g);
  const active = open !== null ? byN.get(open) : undefined;

  return (
    <div className="space-y-3">
      <p className="leading-7 whitespace-pre-wrap">
        {parts.map((part, i) => {
          const m = part.match(/^\[(\d+)\]$/);
          const n = m ? Number(m[1]) : null;
          if (n !== null && byN.has(n)) {
            return (
              <button
                key={i}
                type="button"
                onClick={() => setOpen(open === n ? null : n)}
                aria-expanded={open === n}
                aria-label={`Show source ${n}`}
                className="bg-primary/10 text-primary hover:bg-primary/20 mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded px-1 align-baseline text-xs font-semibold"
              >
                {n}
              </button>
            );
          }
          return <Fragment key={i}>{part.replace(/\*\*/g, "")}</Fragment>;
        })}
      </p>
      {active && (
        <blockquote className="border-primary bg-muted rounded-md border-l-4 p-3 text-sm">
          <p className="text-muted-foreground mb-1 text-xs font-medium">
            [{active.n}] {active.docName}
          </p>
          <p className="whitespace-pre-wrap">{active.text}</p>
        </blockquote>
      )}
      {sources && sources.passages.length > 0 && (
        <details className="text-sm">
          <summary className="text-muted-foreground cursor-pointer">
            {sources.passages.length} retrieved passage{sources.passages.length === 1 ? "" : "s"}
          </summary>
          <ol className="mt-2 space-y-2">
            {sources.passages.map((p) => (
              <li key={p.id} className="rounded-md border p-2">
                <span className="font-medium">[{p.n}]</span> <span className="text-muted-foreground">{p.docName}</span>
                <p className="mt-1 line-clamp-3">{p.text}</p>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
