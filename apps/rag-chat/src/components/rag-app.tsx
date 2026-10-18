"use client";

import { useChat } from "@ai-sdk/react";
import { Alert, Button, Card, CardContent, EmptyState, Spinner, Textarea } from "@portfolio/ui";
import { DefaultChatTransport } from "ai";
import { MessageSquareText, Send, Square } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { chunkDocument, type Chunk } from "@/lib/chunk";
import { readableError } from "@/lib/errors";
import { LIMITS } from "@/lib/limits";
import type { Passage } from "@/lib/prompt";
import { createHybridRetriever } from "@/lib/retrieval";
import { SAMPLE_DOC, SAMPLE_QUESTIONS } from "@/lib/sample-doc";
import type { LoadedDocument, RagUIMessage } from "@/lib/types";
import { Answer } from "./answer";
import { DocumentsPanel } from "./documents-panel";

let docCounter = 0;

export function RagApp() {
  const [documents, setDocuments] = useState<LoadedDocument[]>([]);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const retriever = useMemo(() => createHybridRetriever(chunks), [chunks]);
  const { messages, sendMessage, status, error, stop, clearError } = useChat<RagUIMessage>({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const busy = status === "submitted" || status === "streaming";

  function addDocument(name: string, text: string, extra: Partial<LoadedDocument> = {}) {
    const id = `doc${++docCounter}`;
    const docChunks = chunkDocument({ id, name, text });
    setChunks((c) => [...c, ...docChunks]);
    setDocuments((d) => [...d, { id, name, chars: text.length, chunks: docChunks.length, truncated: false, ...extra }]);
  }

  async function upload(file: File) {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/ingest", { method: "POST", body: form });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error(body?.error?.message ?? `Upload failed (${res.status}).`);
    addDocument(body.name, body.text, { pages: body.pages, truncated: body.truncated });
  }

  function removeDocument(id: string) {
    setDocuments((d) => d.filter((x) => x.id !== id));
    setChunks((c) => c.filter((x) => x.docId !== id));
  }

  function ask(question: string) {
    const q = question.trim();
    setInputError(null);
    if (!q) return setInputError("Please type a question.");
    if (q.length > LIMITS.maxQuestionChars)
      return setInputError(`Questions are limited to ${LIMITS.maxQuestionChars} characters.`);
    if (documents.length === 0) return setInputError("Upload a document or load the sample first.");

    // Retrieval runs client-side; only the top passages are sent to the server.
    const passages: Passage[] = retriever.search(q, LIMITS.topK).map(({ chunk }) => ({
      id: chunk.id,
      docName: chunk.docName,
      text: chunk.text.slice(0, LIMITS.maxPassageChars),
    }));
    clearError();
    void sendMessage({ text: q }, { body: { passages } });
    setInput("");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <DocumentsPanel
        documents={documents}
        onUpload={upload}
        onRemove={removeDocument}
        onLoadSample={() => addDocument(SAMPLE_DOC.name, SAMPLE_DOC.text)}
      />

      <Card className="flex min-h-[560px] flex-col">
        <CardContent className="flex flex-1 flex-col gap-4 pt-5">
          <div className="flex-1 space-y-5" aria-live="polite">
            {messages.length === 0 ? (
              <EmptyState
                icon={<MessageSquareText />}
                title={documents.length ? "Ask a question about your documents" : "No documents yet"}
                description={
                  documents.length
                    ? "Answers cite the passages they came from. Click a number to see the source."
                    : "Upload a PDF or text file, or load the sample policy to try it instantly."
                }
                action={
                  documents.length ? (
                    <div className="flex flex-wrap justify-center gap-2">
                      {SAMPLE_QUESTIONS.map((q) => (
                        <Button key={q} variant="outline" size="sm" onClick={() => ask(q)}>
                          {q}
                        </Button>
                      ))}
                    </div>
                  ) : undefined
                }
              />
            ) : (
              messages.map((m) => {
                const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
                const sources = m.parts.find((p) => p.type === "data-sources")?.data;
                return (
                  <div key={m.id} className={m.role === "user" ? "flex justify-end" : ""}>
                    {m.role === "user" ? (
                      <p className="bg-primary text-primary-foreground max-w-[80%] rounded-lg px-3 py-2">{text}</p>
                    ) : (
                      <div className="rounded-lg border p-4">
                        {text ? <Answer text={text} sources={sources} /> : <Spinner label="Thinking…" />}
                        {sources && sources.passages.length === 0 && (
                          <p className="text-muted-foreground mt-2 text-xs">No passages matched this question.</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {status === "submitted" && messages.at(-1)?.role === "user" && <Spinner label="Retrieving and thinking…" />}
            {error && (
              <Alert variant="error" title="The answer couldn't be generated">
                {readableError(error)}
              </Alert>
            )}
          </div>

          <form
            ref={formRef}
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <label htmlFor="question" className="sr-only">
              Your question
            </label>
            <div className="flex gap-2">
              <Textarea
                id="question"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    formRef.current?.requestSubmit();
                  }
                }}
                placeholder={documents.length ? "Ask about your documents…" : "Load a document first"}
                maxLength={LIMITS.maxQuestionChars}
                aria-invalid={!!inputError}
                aria-describedby={inputError ? "question-error" : undefined}
                className="min-h-12"
                rows={2}
              />
              {busy ? (
                <Button variant="outline" onClick={() => void stop()} aria-label="Stop generating">
                  <Square aria-hidden />
                </Button>
              ) : (
                <Button type="submit" aria-label="Send question">
                  <Send aria-hidden />
                </Button>
              )}
            </div>
            {inputError && (
              <p id="question-error" className="text-destructive text-sm">
                {inputError}
              </p>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
