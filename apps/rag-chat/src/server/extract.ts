import { extractText, getDocumentProxy } from "unpdf";
import { LIMITS } from "@/lib/limits";
import type { FileKind } from "@/lib/file-validation";

export interface ExtractedDoc {
  text: string;
  pages?: number;
  truncated: boolean;
}

/** Extract plain text, capping length so very long documents stay within prompt and memory budgets. */
export async function extractDocumentText(kind: FileKind, bytes: Uint8Array): Promise<ExtractedDoc> {
  let text: string;
  let pages: number | undefined;
  if (kind === "pdf") {
    const pdf = await getDocumentProxy(bytes);
    const result = await extractText(pdf, { mergePages: true });
    text = result.text;
    pages = result.totalPages;
  } else {
    text = new TextDecoder().decode(bytes);
  }
  const truncated = text.length > LIMITS.maxDocChars;
  return { text: truncated ? text.slice(0, LIMITS.maxDocChars) : text, pages, truncated };
}
