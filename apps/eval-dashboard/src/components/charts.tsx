"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CaseResult } from "@/lib/types";

const axis = { stroke: "var(--color-muted-foreground)", fontSize: 12 };
const tooltipStyle = {
  background: "var(--color-card)",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  color: "var(--color-foreground)",
};

function ChartFrame({ title, children, summary }: { title: string; summary: string; children: React.ReactElement }) {
  return (
    <figure className="rounded-xl border p-4">
      <figcaption className="mb-3 text-sm font-medium">{title}</figcaption>
      {/* Charts are visual; the sr-only summary gives screen readers the same information. */}
      <p className="sr-only">{summary}</p>
      <div className="h-56" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

export function LatencyChart({ results }: { results: CaseResult[] }) {
  const data = results.map((r) => ({ name: r.caseId, latency: r.latencyMs, passed: r.passed }));
  return (
    <ChartFrame title="Latency per case (ms)" summary={data.map((d) => `${d.name}: ${d.latency} ms`).join(", ")}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
        <XAxis dataKey="name" {...axis} interval={0} angle={-30} textAnchor="end" height={60} />
        <YAxis {...axis} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="latency" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartFrame>
  );
}

export function ScorerChart({ data }: { data: Array<{ scorer: string; passRate: number; count: number }> }) {
  const rows = data.map((d) => ({ ...d, pct: Math.round(d.passRate * 100) }));
  return (
    <ChartFrame
      title="Pass rate by scorer (%)"
      summary={rows.map((d) => `${d.scorer}: ${d.pct}% of ${d.count}`).join(", ")}
    >
      <BarChart data={rows}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
        <XAxis dataKey="scorer" {...axis} />
        <YAxis domain={[0, 100]} {...axis} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="pct" fill="var(--color-success)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartFrame>
  );
}

export function TrendChart({
  data,
}: {
  data: Array<{ label: string; passRate: number; costUsd: number; model: string }>;
}) {
  return (
    <ChartFrame
      title="Pass rate across runs (%)"
      summary={data.map((d) => `Run ${d.label} (${d.model}): ${d.passRate}%`).join(", ")}
    >
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
        <XAxis dataKey="label" {...axis} />
        <YAxis domain={[0, 100]} {...axis} />
        <Tooltip contentStyle={tooltipStyle} />
        <Line type="monotone" dataKey="passRate" stroke="var(--color-primary)" strokeWidth={2} dot />
      </LineChart>
    </ChartFrame>
  );
}

export function CostChart({ data }: { data: Array<{ label: string; costUsd: number }> }) {
  const rows = data.map((d) => ({ ...d, cost: Number(d.costUsd.toFixed(5)) }));
  return (
    <ChartFrame title="Estimated cost per run (USD)" summary={rows.map((d) => `Run ${d.label}: $${d.cost}`).join(", ")}>
      <BarChart data={rows}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
        <XAxis dataKey="label" {...axis} />
        <YAxis {...axis} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="cost" fill="var(--color-warning)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartFrame>
  );
}
