import { AppError, enforceRateLimit, errorResponse, headersFromError } from "@portfolio/ai/server";
import { validateFileBytes } from "@/lib/file-validation";
import { LIMITS } from "@/lib/limits";
import { extractDocumentText } from "@/server/extract";
import { ingestLimiter } from "@/server/limiter";

export const runtime = "nodejs";
export const maxDuration = 30;

export interface IngestResponse {
  name: string;
  text: string;
  pages?: number;
  truncated: boolean;
}

/**
 * Validate an uploaded file and return its text. Nothing is stored: the
 * client chunks and indexes the text in memory, so the server stays stateless.
 */
export async function POST(req: Request) {
  let rateHeaders: Record<string, string> = {};
  try {
    rateHeaders = enforceRateLimit(req, ingestLimiter);
    const declared = Number(req.headers.get("content-length") ?? "0");
    // Multipart overhead is small; reject obviously oversized bodies before parsing.
    if (declared > LIMITS.maxFileBytes + 64 * 1024) {
      throw new AppError("payload_too_large", `Files are limited to ${LIMITS.maxFileBytes / 1024 / 1024} MB.`, 413);
    }
    const form = await req.formData().catch(() => {
      throw new AppError("bad_request", "Expected a multipart form upload.", 400);
    });
    const file = form.get("file");
    if (!(file instanceof File)) throw new AppError("bad_request", "No file was uploaded.", 400);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = validateFileBytes({ name: file.name, size: bytes.byteLength }, bytes);
    if (!check.ok) throw new AppError("unsupported_media_type", check.message, 415);

    const doc = await extractDocumentText(check.kind, bytes).catch(() => {
      throw new AppError(
        "unsupported_media_type",
        "Couldn't read text from this file. Is it a scanned or encrypted PDF?",
        422,
      );
    });
    if (!doc.text.trim()) {
      throw new AppError(
        "unsupported_media_type",
        "No extractable text found (scanned PDFs need OCR, which isn't supported).",
        422,
      );
    }

    const body: IngestResponse = { name: file.name.slice(0, 120), ...doc };
    return Response.json(body, { headers: rateHeaders });
  } catch (error) {
    return errorResponse(error, { ...rateHeaders, ...headersFromError(error) });
  }
}
