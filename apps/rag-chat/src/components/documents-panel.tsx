"use client";

import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Spinner,
} from "@portfolio/ui";
import { FileText, Trash2, Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import { validateFileMeta } from "@/lib/file-validation";
import { LIMITS } from "@/lib/limits";
import type { LoadedDocument } from "@/lib/types";

export interface DocumentsPanelProps {
  documents: LoadedDocument[];
  onUpload: (file: File) => Promise<void>;
  onRemove: (id: string) => void;
  onLoadSample: () => void;
}

export function DocumentsPanel({ documents, onUpload, onRemove, onLoadSample }: DocumentsPanelProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const full = documents.length >= LIMITS.maxDocuments;

  async function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    if (full) return setError(`You can load up to ${LIMITS.maxDocuments} documents.`);
    const check = validateFileMeta(file);
    if (!check.ok) return setError(check.message);
    setBusy(true);
    try {
      await onUpload(file);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Documents</CardTitle>
        <CardDescription>
          PDF, .txt or .md, up to {LIMITS.maxFileBytes / 1024 / 1024} MB each. Kept in your browser only.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`rounded-lg border-2 border-dashed p-5 text-center transition-colors ${dragging ? "border-primary bg-primary/5" : ""}`}
        >
          <label htmlFor={inputId} className="flex cursor-pointer flex-col items-center gap-2 text-sm">
            <Upload aria-hidden className="text-muted-foreground size-5" />
            <span>
              <span className="text-primary font-medium underline-offset-4 hover:underline">Choose a file</span> or drag
              it here
            </span>
          </label>
          <input
            id={inputId}
            ref={inputRef}
            type="file"
            accept=".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown"
            className="sr-only"
            disabled={busy || full}
            onChange={(e) => void handleFiles(e.target.files)}
          />
        </div>
        {busy && <Spinner label="Reading and indexing…" />}
        {error && (
          <Alert variant="error" title="Upload failed">
            {error}
          </Alert>
        )}

        {documents.length === 0 ? (
          <Button variant="secondary" className="w-full" onClick={onLoadSample}>
            <FileText aria-hidden /> Load sample policy document
          </Button>
        ) : (
          <ul className="space-y-2" aria-label="Loaded documents">
            {documents.map((d) => (
              <li key={d.id} className="flex items-start gap-2 rounded-md border p-2 text-sm">
                <FileText aria-hidden className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium" title={d.name}>
                    {d.name}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {d.chunks} chunks · {(d.chars / 1000).toFixed(1)}k chars
                    {d.pages ? ` · ${d.pages} page${d.pages === 1 ? "" : "s"}` : ""}
                  </p>
                  {d.truncated && (
                    <Badge variant="warning" className="mt-1">
                      Truncated to first {LIMITS.maxDocChars / 1000}k characters
                    </Badge>
                  )}
                </div>
                <Button variant="ghost" size="icon" aria-label={`Remove ${d.name}`} onClick={() => onRemove(d.id)}>
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
