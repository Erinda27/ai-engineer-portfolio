import { isIP } from "node:net";

/**
 * SSRF protection helpers. The agent can be steered by fetched content, so
 * every URL it requests is treated as hostile: only public http(s) hosts on
 * standard ports are allowed, and every resolved IP is checked (see
 * `safe-fetch.ts`, which pins the check to the actual connection).
 */

function ipv4ToInt(ip: string): number {
  return ip.split(".").reduce((acc, octet) => (acc << 8) + Number(octet), 0) >>> 0;
}

const V4_BLOCKED: Array<[string, number]> = [
  ["0.0.0.0", 8], // "this" network
  ["10.0.0.0", 8], // private
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8], // loopback
  ["169.254.0.0", 16], // link-local, incl. cloud metadata 169.254.169.254
  ["172.16.0.0", 12], // private
  ["192.0.0.0", 24], // IETF protocol assignments
  ["192.0.2.0", 24], // TEST-NET-1
  ["192.168.0.0", 16], // private
  ["198.18.0.0", 15], // benchmarking
  ["198.51.100.0", 24], // TEST-NET-2
  ["203.0.113.0", 24], // TEST-NET-3
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved + broadcast
];

function isBlockedV4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  return V4_BLOCKED.some(([base, bits]) => {
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return (n & mask) === (ipv4ToInt(base) & mask);
  });
}

/** Expand an IPv6 address into 8 hextets (handles `::` and embedded IPv4). */
function expandV6(ip: string): number[] | null {
  let addr = ip
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .split("%")[0]!;
  const v4 = addr.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const n = ipv4ToInt(v4[1]!);
    addr = addr.replace(v4[1]!, `${(n >>> 16).toString(16)}:${(n & 0xffff).toString(16)}`);
  }
  const [head, tail] = addr.split("::");
  const h = head ? head.split(":") : [];
  const t = tail !== undefined ? (tail ? tail.split(":") : []) : [];
  const fill = addr.includes("::") ? 8 - h.length - t.length : 0;
  const parts = [...h, ...Array(fill).fill("0"), ...t].map((x) => parseInt(x || "0", 16));
  return parts.length === 8 && parts.every((x) => Number.isFinite(x)) ? parts : null;
}

function isBlockedV6(ip: string): boolean {
  const p = expandV6(ip);
  if (!p) return true; // unparsable: fail closed
  const allZeroPrefix = p.slice(0, 5).every((x) => x === 0);
  if (p.every((x) => x === 0)) return true; // ::
  if (allZeroPrefix && p[5] === 0 && p[6] === 0 && p[7] === 1) return true; // ::1
  // IPv4-mapped (::ffff:a.b.c.d) and IPv4-compatible: check the embedded v4.
  if (allZeroPrefix && (p[5] === 0xffff || p[5] === 0)) {
    const v4 = `${p[6]! >> 8}.${p[6]! & 0xff}.${p[7]! >> 8}.${p[7]! & 0xff}`;
    return isBlockedV4(v4);
  }
  if ((p[0]! & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((p[0]! & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((p[0]! & 0xff00) === 0xff00) return true; // multicast
  if (p[0] === 0x2001 && p[1] === 0x0db8) return true; // documentation
  if (p[0] === 0x0064 && p[1] === 0xff9b) return true; // NAT64 can reach internal v4
  return false;
}

/** True if the IP must never be contacted from the server. */
export function isPrivateIp(ip: string): boolean {
  const version = isIP(ip.replace(/^\[|\]$/g, ""));
  if (version === 4) return isBlockedV4(ip);
  if (version === 6) return isBlockedV6(ip);
  return true;
}

const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".home.arpa", ".lan", ".corp"];

export type UrlCheck = { ok: true; url: URL } | { ok: false; reason: string };

/** Static URL checks (no DNS). DNS-level checks happen at connect time. */
export function checkUrl(raw: string): UrlCheck {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, reason: "Not a valid URL." };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    return { ok: false, reason: "Only http and https URLs are allowed." };
  if (url.username || url.password) return { ok: false, reason: "URLs with credentials are not allowed." };
  if (url.port && url.port !== "80" && url.port !== "443")
    return { ok: false, reason: "Only standard ports (80/443) are allowed." };

  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host) return { ok: false, reason: "URL has no host." };
  if (host === "localhost" || BLOCKED_HOST_SUFFIXES.some((s) => host.endsWith(s))) {
    return { ok: false, reason: "Local and internal hostnames are blocked." };
  }
  const bare = host.replace(/^\[|\]$/g, "");
  if (isIP(bare) && isPrivateIp(bare))
    return { ok: false, reason: "Private, loopback and link-local addresses are blocked." };
  // Single-label hosts (e.g. "intranet") usually resolve via internal DNS.
  if (!isIP(bare) && !host.includes(".")) return { ok: false, reason: "Hostname must be fully qualified." };
  return { ok: true, url };
}
