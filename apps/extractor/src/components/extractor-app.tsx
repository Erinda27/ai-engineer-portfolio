"use client";

import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Spinner,
  Textarea,
} from "@portfolio/ui";
import { Braces, Wand2 } from "lucide-react";
import { useState } from "react";
import type { ExtractResponse } from "@/app/api/extract/route";
import { SAMPLES } from "@/lib/samples";
import { MAX_INPUT_CHARS, SCHEMAS, SCHEMA_IDS, type SchemaId } from "@/lib/schemas";
import { Attempts } from "./attempts";
import { JsonView } from "./json-view";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; result: ExtractResponse }
  | { status: "error"; message: string; result?: ExtractResponse };

export function ExtractorApp() {
  const [schemaId, setSchemaId] = useState<SchemaId>("invoice");
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const tooLong = text.length > MAX_INPUT_CHARS;

  async function run() {
    if (!text.trim()) return setState({ status: "error", message: "Paste some text first, or load a sample." });
    if (tooLong)
      return setState({
        status: "error",
        message: `Input is limited to ${MAX_INPUT_CHARS.toLocaleString("en")} characters.`,
      });
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ schemaId, text }),
      });
      const body = await res.json();
      if (res.ok) return setState({ status: "done", result: body as ExtractResponse });
      if (res.status === 422) {
        return setState({
          status: "error",
          message: "The output still failed validation after every retry.",
          result: body as ExtractResponse,
        });
      }
      setState({ status: "error", message: body?.error?.message ?? `Request failed (${res.status}).` });
    } catch {
      setState({ status: "error", message: "Network error. Check your connection and try again." });
    }
  }

  const result = state.status === "done" || state.status === "error" ? state.result : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Input</CardTitle>
          <CardDescription>Choose a schema, then paste text or load a sample.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Schema</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {SCHEMA_IDS.map((id) => (
                <label
                  key={id}
                  className={`has-[:focus-visible]:outline-ring cursor-pointer rounded-lg border p-3 text-sm has-[:focus-visible]:outline-2 ${schemaId === id ? "border-primary bg-primary/5" : ""}`}
                >
                  <input
                    type="radio"
                    name="schema"
                    value={id}
                    checked={schemaId === id}
                    onChange={() => setSchemaId(id)}
                    className="sr-only"
                  />
                  <span className="block font-medium">{SCHEMAS[id].label}</span>
                  <span className="text-muted-foreground block text-xs">{SCHEMAS[id].description}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="input-text" className="text-sm font-medium">
                Text
              </label>
              <Button size="sm" variant="ghost" onClick={() => setText(SAMPLES[schemaId])}>
                Load {SCHEMAS[schemaId].label.toLowerCase()} sample
              </Button>
            </div>
            <Textarea
              id="input-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={16}
              className="font-mono text-xs"
              placeholder="Paste an invoice, résumé or email…"
              aria-describedby="char-count"
              aria-invalid={tooLong}
            />
            <p
              id="char-count"
              className={`text-right text-xs ${tooLong ? "text-destructive" : "text-muted-foreground"}`}
            >
              {text.length.toLocaleString("en")} / {MAX_INPUT_CHARS.toLocaleString("en")}
            </p>
          </div>

          <Button onClick={() => void run()} disabled={state.status === "loading"} className="w-full">
            <Wand2 aria-hidden /> Extract {SCHEMAS[schemaId].label}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Result</CardTitle>
          {result && (
            <CardDescription>
              {result.model} · {result.attempts.length} attempt{result.attempts.length === 1 ? "" : "s"} ·{" "}
              {result.usage.inputTokens + result.usage.outputTokens} tokens
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-4" aria-live="polite">
          {state.status === "idle" && (
            <EmptyState icon={<Braces />} title="No result yet" description="Validated JSON will appear here." />
          )}
          {state.status === "loading" && <Spinner label="Extracting and validating…" />}
          {state.status === "error" && (
            <Alert variant="error" title="Extraction failed">
              {state.message}
            </Alert>
          )}
          {state.status === "done" && <JsonView value={state.result.data} filename={`${schemaId}-extraction.json`} />}
          {result && result.attempts.length > 0 && (
            <details open={!result.ok || result.attempts.length > 1}>
              <summary className="text-muted-foreground cursor-pointer text-sm">Validation log</summary>
              <div className="mt-2">
                <Attempts attempts={result.attempts} />
              </div>
            </details>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
