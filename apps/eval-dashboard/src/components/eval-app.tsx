"use client";

import { formatUsd } from "@portfolio/ai";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Label,
  Select,
  downloadFile,
} from "@portfolio/ui";
import { BarChart3, Download, Play, Square, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { passRateByScorer, runTrend, summarize } from "@/lib/metrics";
import { runSuite } from "@/lib/runner";
import { SAMPLE_SUITE } from "@/lib/sample-suite";
import { createRunStore, parseRunsFile } from "@/lib/storage";
import { MODEL_OPTIONS, type EvalSuite, type ModelOption } from "@/lib/suite";
import type { CaseResult, EvalRun } from "@/lib/types";
import { CostChart, LatencyChart, ScorerChart, TrendChart } from "./charts";
import { ResultsTable } from "./results-table";
import { SuiteEditor } from "./suite-editor";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border p-4">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

export function EvalApp({ mode, defaultModel }: { mode: "live" | "demo"; defaultModel: ModelOption }) {
  const store = useMemo(() => createRunStore(typeof window === "undefined" ? undefined : window.localStorage), []);
  const [runs, setRuns] = useState<EvalRun[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [suite, setSuite] = useState<EvalSuite>(SAMPLE_SUITE);
  const [model, setModel] = useState<ModelOption>(defaultModel);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  // Hydrate from localStorage after mount (not during SSR).
  useEffect(() => {
    const loaded = store.load();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from browser storage
    setRuns(loaded);
    setSelectedId(loaded.at(-1)?.id ?? null);
  }, [store]);

  function persist(next: EvalRun[]) {
    setRuns(next);
    store.save(next);
  }

  async function start() {
    setError(null);
    const controller = new AbortController();
    abortRef.current = controller;
    const run: EvalRun = {
      id: crypto.randomUUID(),
      suiteId: suite.id,
      suiteName: suite.name,
      model: mode === "demo" ? `demo (${model} pricing)` : model,
      mode,
      startedAt: new Date().toISOString(),
      results: [],
    };
    let current = run;
    setRuns((r) => [...r, run]);
    setSelectedId(run.id);
    setRunning(true);
    setProgress(0);
    let failures = 0;

    const results = await runSuite(
      suite.cases,
      async (testCase, signal) => {
        const res = await fetch("/api/run-case", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ testCase, model }),
          signal,
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
        return body.result as CaseResult;
      },
      {
        signal: controller.signal,
        onResult: (r) => {
          if (r.error) failures++;
          current = { ...current, results: [...current.results, r] };
          const snapshot = current;
          setRuns((all) => all.map((x) => (x.id === snapshot.id ? snapshot : x)));
          setProgress((p) => p + 1);
        },
      },
    );

    // Keep suite order in the saved run regardless of completion order.
    const order = new Map(suite.cases.map((c, i) => [c.id, i]));
    const finished: EvalRun = {
      ...current,
      results: [...results].sort((a, b) => order.get(a.caseId)! - order.get(b.caseId)!),
      finishedAt: controller.signal.aborted ? undefined : new Date().toISOString(),
    };
    setRuns((all) => {
      const next = all.map((x) => (x.id === finished.id ? finished : x));
      store.save(next);
      return next;
    });
    if (controller.signal.aborted) setError("Run stopped. Partial results are shown and were not added to the trend.");
    else if (failures === suite.cases.length)
      setError("Every case failed. Check the server logs, API key or rate limit.");
    setRunning(false);
  }

  const selected = runs.find((r) => r.id === selectedId) ?? runs.at(-1);
  const summary = selected ? summarize(selected.results) : null;
  const trend = runTrend(runs);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Run a suite</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="model">Model</Label>
              <Select
                id="model"
                value={model}
                onChange={(e) => setModel(e.target.value as ModelOption)}
                disabled={running}
              >
                {MODEL_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </div>
            <p className="text-muted-foreground text-sm">
              {suite.name}: {suite.cases.length} cases
            </p>
            <div className="ml-auto flex gap-2">
              {running ? (
                <Button variant="outline" onClick={() => abortRef.current?.abort()}>
                  <Square aria-hidden /> Stop
                </Button>
              ) : (
                <Button onClick={() => void start()}>
                  <Play aria-hidden /> Run suite
                </Button>
              )}
            </div>
          </div>
          {running && (
            <div>
              <div
                role="progressbar"
                aria-label="Suite progress"
                aria-valuemin={0}
                aria-valuemax={suite.cases.length}
                aria-valuenow={progress}
                className="bg-muted h-2 overflow-hidden rounded-full"
              >
                <div
                  className="bg-primary h-full transition-all"
                  style={{ width: `${(progress / suite.cases.length) * 100}%` }}
                />
              </div>
              <p className="text-muted-foreground mt-1 text-xs">
                {progress} / {suite.cases.length} cases
              </p>
            </div>
          )}
          {error && <Alert variant="warning">{error}</Alert>}
          <details>
            <summary className="text-muted-foreground cursor-pointer text-sm">Edit test suite</summary>
            <div className="mt-3">
              <SuiteEditor suite={suite} onChange={setSuite} />
            </div>
          </details>
        </CardContent>
      </Card>

      {!selected ? (
        <EmptyState
          icon={<BarChart3 />}
          title="No runs yet"
          description="Run the starter suite to see pass rate, latency and cost."
        />
      ) : (
        <>
          <section aria-labelledby="summary-title" className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="summary-title" className="text-lg font-semibold">
                Run summary
              </h2>
              <Label htmlFor="run-select" className="sr-only">
                Select run
              </Label>
              <Select
                id="run-select"
                className="ml-auto w-auto"
                value={selected.id}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {[...runs].reverse().map((r) => (
                  <option key={r.id} value={r.id}>
                    {new Date(r.startedAt).toLocaleString()} · {r.model}
                    {r.finishedAt ? "" : " (incomplete)"}
                  </option>
                ))}
              </Select>
            </div>
            {summary && (
              <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
                <Stat
                  label="Pass rate"
                  value={`${Math.round(summary.passRate * 100)}% (${summary.passed}/${summary.total})`}
                />
                <Stat label="Avg latency" value={`${Math.round(summary.avgLatencyMs)} ms`} />
                <Stat label="p95 latency" value={`${Math.round(summary.p95LatencyMs)} ms`} />
                <Stat label="Tokens" value={summary.totalTokens.toLocaleString("en")} />
                <Stat label="Est. cost" value={formatUsd(summary.costUsd)} />
              </dl>
            )}
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <LatencyChart results={selected.results} />
            <ScorerChart data={passRateByScorer(selected.results)} />
            {trend.length > 0 && <TrendChart data={trend} />}
            {trend.length > 0 && <CostChart data={trend} />}
          </div>

          <ResultsTable results={selected.results} />
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={runs.length === 0}
          onClick={() => downloadFile("eval-runs.json", JSON.stringify(runs, null, 2))}
        >
          <Download aria-hidden /> Export runs
        </Button>
        <Button variant="outline" size="sm" onClick={() => importRef.current?.click()}>
          <Upload aria-hidden /> Import runs
        </Button>
        <input
          ref={importRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Import runs file"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              const imported = parseRunsFile(await file.text());
              if (imported.length === 0) throw new Error();
              const ids = new Set(runs.map((r) => r.id));
              persist([...runs, ...imported.filter((r) => !ids.has(r.id))]);
            } catch {
              setError("That file doesn't contain valid exported runs.");
            }
            e.target.value = "";
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          disabled={runs.length === 0 || running}
          onClick={() => {
            persist([]);
            setSelectedId(null);
          }}
        >
          <Trash2 aria-hidden /> Clear history
        </Button>
      </div>
    </div>
  );
}
