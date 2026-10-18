"use client";

import { useChat } from "@ai-sdk/react";
import { Alert, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Input, Spinner } from "@portfolio/ui";
import { DefaultChatTransport } from "ai";
import { Bot, Play, Square } from "lucide-react";
import { useState } from "react";
import { buildTrace } from "@/lib/trace";
import { MAX_QUESTION_CHARS, type AgentUIMessage } from "@/lib/types";
import { ToolCallCard } from "./tool-call-card";

const EXAMPLES = [
  "What is (1250 * 1.08) / 12?",
  "Who designed the Eiffel Tower and when was it completed?",
  "Summarize what retrieval-augmented generation is.",
];

function readableError(error: Error): string {
  try {
    return (JSON.parse(error.message) as { error?: { message?: string } }).error?.message ?? error.message;
  } catch {
    return error.message || "Something went wrong.";
  }
}

export function AgentApp() {
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const { messages, sendMessage, status, error, stop, setMessages } = useChat<AgentUIMessage>({
    transport: new DefaultChatTransport({ api: "/api/agent" }),
  });
  const busy = status === "submitted" || status === "streaming";

  function run(question: string) {
    const q = question.trim();
    setInputError(null);
    if (!q) return setInputError("Please enter a question.");
    if (q.length > MAX_QUESTION_CHARS)
      return setInputError(`Questions are limited to ${MAX_QUESTION_CHARS} characters.`);
    // Each run is independent: clear the previous trace.
    setMessages([]);
    void sendMessage({ text: q });
    setInput("");
  }

  const question = messages.find((m) => m.role === "user");
  const reply = messages.findLast((m) => m.role === "assistant");
  const trace = reply ? buildTrace(reply) : null;
  const runInfo = reply?.parts.find((p) => p.type === "data-run")?.data;
  const notice = reply?.parts.find((p) => p.type === "data-notice")?.data;

  return (
    <div className="space-y-6">
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(input);
        }}
      >
        <label htmlFor="question" className="text-sm font-medium">
          Research question
        </label>
        <div className="flex gap-2">
          <Input
            id="question"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. When was the Eiffel Tower completed, and how many years ago was that?"
            maxLength={MAX_QUESTION_CHARS}
            aria-invalid={!!inputError}
            aria-describedby={inputError ? "question-error" : undefined}
          />
          {busy ? (
            <Button variant="outline" onClick={() => void stop()}>
              <Square aria-hidden /> Stop
            </Button>
          ) : (
            <Button type="submit">
              <Play aria-hidden /> Run
            </Button>
          )}
        </div>
        {inputError && (
          <p id="question-error" className="text-destructive text-sm">
            {inputError}
          </p>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          {EXAMPLES.map((ex) => (
            <Button key={ex} size="sm" variant="secondary" disabled={busy} onClick={() => run(ex)}>
              {ex}
            </Button>
          ))}
        </div>
      </form>

      {!question && !busy && (
        <EmptyState
          icon={<Bot />}
          title="No run yet"
          description="Ask a question. The agent plans, calls tools, and shows every step it takes."
        />
      )}

      {question && (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Trace</CardTitle>
              {runInfo && (
                <span className="text-muted-foreground text-xs">
                  {trace?.steps ?? 0} / {runInfo.maxSteps} steps
                </span>
              )}
            </CardHeader>
            <CardContent>
              {!trace || trace.items.length === 0 ? (
                busy ? (
                  <Spinner label="Planning…" />
                ) : (
                  <p className="text-muted-foreground text-sm">The agent answered without using tools.</p>
                )
              ) : (
                <ol className="space-y-3" aria-label="Agent steps" aria-live="polite">
                  {trace.items.map((item, i) =>
                    item.kind === "tool" ? (
                      <ToolCallCard key={item.id} call={item.call} step={item.step} />
                    ) : (
                      <li key={i} className="text-muted-foreground text-sm italic">
                        {item.text}
                      </li>
                    ),
                  )}
                </ol>
              )}
            </CardContent>
          </Card>

          <Card role="region" aria-label="Answer">
            <CardHeader>
              <CardTitle>Answer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm font-medium">
                {question.parts.map((p) => (p.type === "text" ? p.text : "")).join("")}
              </p>
              {trace?.answer ? (
                <p className="text-sm leading-6 whitespace-pre-wrap">
                  {trace.answer.replace(/\*\*/g, "").replace(/`/g, "")}
                </p>
              ) : busy ? (
                <Spinner label="Working…" />
              ) : null}
              {notice && <Alert variant="warning">{notice.message}</Alert>}
            </CardContent>
          </Card>
        </div>
      )}

      {error && (
        <Alert variant="error" title="The run failed">
          {readableError(error)}
        </Alert>
      )}
    </div>
  );
}
