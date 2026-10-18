import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import type { LookupFunction } from "node:net";
import { Agent, fetch as undiciFetch } from "undici";
import { checkUrl, isPrivateIp } from "@/lib/ssrf";

export class FetchBlockedError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "FetchBlockedError";
  }
}

/**
 * DNS lookup that refuses private addresses. Because undici calls this for the
 * real connection, a hostname cannot pass a pre-check and then re-resolve to
 * 127.0.0.1 (DNS rebinding).
 */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = addresses as LookupAddress[];
    const bad = list.find((a) => isPrivateIp(a.address));
    if (bad || list.length === 0) {
      return callback(new FetchBlockedError(`Blocked: ${hostname} resolves to a non-public address.`), "", 4);
    }
    if (options.all) return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, list);
    callback(null, list[0]!.address, list[0]!.family);
  });
};

const agent = new Agent({ connect: { lookup: safeLookup, timeout: 5_000 }, headersTimeout: 8_000, bodyTimeout: 8_000 });

export interface SafeFetchResult {
  url: string;
  status: number;
  contentType: string;
  body: string;
  truncated: boolean;
}

export interface SafeFetchOptions {
  maxBytes?: number;
  maxRedirects?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Injectable for tests. */
  fetchImpl?: typeof undiciFetch;
}

const ALLOWED_TYPES = ["text/html", "text/plain", "application/json", "application/xhtml+xml", "text/markdown"];

/**
 * Fetch a public URL with SSRF protection, manual redirect handling (each hop
 * re-validated), a byte cap and a timeout.
 */
export async function safeFetch(raw: string, opts: SafeFetchOptions = {}): Promise<SafeFetchResult> {
  const { maxBytes = 1_000_000, maxRedirects = 3, timeoutMs = 8_000, fetchImpl = undiciFetch } = opts;
  const signal = AbortSignal.any([AbortSignal.timeout(timeoutMs), ...(opts.signal ? [opts.signal] : [])]);
  let current = raw;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const check = checkUrl(current);
    if (!check.ok) throw new FetchBlockedError(check.reason);

    const res = await fetchImpl(check.url, {
      dispatcher: agent,
      redirect: "manual",
      signal,
      headers: {
        "user-agent": "PortfolioResearchAgent/1.0 (+demo)",
        accept: "text/html,text/plain,application/json;q=0.9",
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      await res.body?.cancel();
      if (!location) throw new Error(`Redirect without location from ${check.url.host}.`);
      current = new URL(location, check.url).toString();
      continue;
    }

    const contentType = (res.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
    if (!ALLOWED_TYPES.includes(contentType)) {
      await res.body?.cancel();
      throw new Error(`Unsupported content type "${contentType || "unknown"}". Only text and HTML pages can be read.`);
    }

    // undici types its body as a node:stream/web ReadableStream; same runtime object.
    const { text, truncated } = await readCapped(res.body as ReadableStream<Uint8Array> | null, maxBytes);
    return { url: check.url.toString(), status: res.status, contentType, body: text, truncated };
  }
  throw new Error("Too many redirects.");
}

async function readCapped(body: ReadableStream<Uint8Array> | null, maxBytes: number) {
  if (!body) return { text: "", truncated: false };
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return { text: text + decoder.decode(), truncated: false };
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      return { text: text + decoder.decode(value.subarray(0, value.byteLength - (bytes - maxBytes))), truncated: true };
    }
    text += decoder.decode(value, { stream: true });
  }
}
