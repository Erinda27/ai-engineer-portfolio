export interface Chunk {
  /** Stable id: `${docId}#${index}`. */
  id: string;
  docId: string;
  docName: string;
  index: number;
  text: string;
}

export interface ChunkOptions {
  /** Target chunk size in characters (~250 tokens at 1000). */
  size?: number;
  /** Characters of trailing context repeated at the start of the next chunk. */
  overlap?: number;
}

/** Collapse whitespace noise from PDF extraction while keeping paragraph breaks. */
export function normalizeText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/-\n(?=[a-z])/g, "") // re-join words hyphenated across lines
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Split a document into overlapping chunks, preferring paragraph and then
 * sentence boundaries so passages read naturally when cited.
 */
export function chunkDocument(
  doc: { id: string; name: string; text: string },
  { size = 1000, overlap = 150 }: ChunkOptions = {},
): Chunk[] {
  if (overlap >= size) throw new Error("overlap must be smaller than size");
  const text = normalizeText(doc.text);
  if (!text) return [];

  // Break into sentence-ish units first, so we never cut mid-sentence unless a sentence is huge.
  const units = text
    .split(/\n{2,}/)
    .flatMap((para) => para.match(/[^.!?\n]+(?:[.!?]+["')\]]?|\n|$)\s*/g) ?? [para])
    .map((u) => u.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .flatMap((u) => (u.length > size ? hardSplit(u, size) : [u]));

  const chunks: string[] = [];
  let current = "";
  for (const unit of units) {
    if (current && current.length + unit.length + 1 > size) {
      chunks.push(current);
      const carry = tail(current, overlap);
      // Only carry overlap if the next chunk still fits within `size`.
      current = carry.length + unit.length + 1 <= size ? carry : "";
    }
    current = current ? `${current} ${unit}` : unit;
  }
  if (current) chunks.push(current);

  return chunks.map((t, index) => ({ id: `${doc.id}#${index}`, docId: doc.id, docName: doc.name, index, text: t }));
}

function hardSplit(text: string, size: number): string[] {
  const parts: string[] = [];
  for (let i = 0; i < text.length; i += size) parts.push(text.slice(i, i + size));
  return parts;
}

/** Last `n` characters, starting at a word boundary. */
function tail(text: string, n: number): string {
  if (n <= 0) return "";
  const slice = text.slice(-n);
  const firstSpace = slice.indexOf(" ");
  return firstSpace > 0 ? slice.slice(firstSpace + 1) : slice;
}
