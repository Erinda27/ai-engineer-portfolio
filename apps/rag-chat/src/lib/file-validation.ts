import { ACCEPTED_EXTENSIONS, LIMITS } from "./limits";

export type FileKind = "pdf" | "text";
export type ValidationResult = { ok: true; kind: FileKind } | { ok: false; message: string };

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
}

/**
 * Cheap checks that work in the browser before upload (name, size), so users
 * get instant feedback. The server repeats these and also checks content.
 */
export function validateFileMeta(file: { name: string; size: number }): ValidationResult {
  const ext = extensionOf(file.name);
  if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(ext)) {
    return { ok: false, message: `Unsupported file type "${ext || "none"}". Upload a PDF, .txt or .md file.` };
  }
  if (file.size === 0) return { ok: false, message: "That file is empty." };
  if (file.size > LIMITS.maxFileBytes) {
    return { ok: false, message: `Files are limited to ${LIMITS.maxFileBytes / 1024 / 1024} MB.` };
  }
  return { ok: true, kind: ext === ".pdf" ? "pdf" : "text" };
}

/**
 * Content sniffing: extension and MIME type are client-controlled, so verify
 * the bytes. PDFs must start with `%PDF-`; text must be valid UTF-8 without NULs.
 */
export function validateFileBytes(file: { name: string; size: number }, bytes: Uint8Array): ValidationResult {
  const meta = validateFileMeta(file);
  if (!meta.ok) return meta;
  if (meta.kind === "pdf") {
    const header = new TextDecoder().decode(bytes.subarray(0, 5));
    return header === "%PDF-" ? meta : { ok: false, message: "This file has a .pdf name but is not a valid PDF." };
  }
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (text.includes("\u0000")) return { ok: false, message: "This doesn't look like a text file." };
  } catch {
    return { ok: false, message: "Text files must be UTF-8 encoded." };
  }
  return meta;
}
