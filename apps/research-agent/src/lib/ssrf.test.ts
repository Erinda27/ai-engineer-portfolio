import { describe, expect, it } from "vitest";
import { checkUrl, isPrivateIp } from "./ssrf";

describe("isPrivateIp", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
  ])("blocks %s", (ip) => expect(isPrivateIp(ip)).toBe(true));
  it.each(["::1", "::", "fe80::1", "fc00::1", "fd12:3456::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1", "64:ff9b::a00:1"])(
    "blocks IPv6 %s",
    (ip) => expect(isPrivateIp(ip)).toBe(true),
  );
  it.each(["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700:4700::1111", "::ffff:8.8.8.8"])("allows public %s", (ip) =>
    expect(isPrivateIp(ip)).toBe(false),
  );
  it("fails closed on garbage", () => expect(isPrivateIp("not-an-ip")).toBe(true));
});

describe("checkUrl", () => {
  it("allows public https URLs", () => {
    expect(checkUrl("https://en.wikipedia.org/wiki/Eiffel_Tower").ok).toBe(true);
  });
  it.each([
    ["file:///etc/passwd", /http and https/],
    ["ftp://example.com", /http and https/],
    ["http://localhost:3000", /ports|Local/],
    ["http://localhost", /Local/],
    ["http://app.internal/admin", /Local/],
    ["http://127.0.0.1/", /Private/],
    ["http://[::1]/", /Private/],
    ["http://169.254.169.254/latest/meta-data", /Private/],
    ["http://user:pass@example.com", /credentials/],
    ["https://example.com:8443", /ports/],
    ["http://intranet/", /fully qualified/],
    ["not a url", /valid URL/],
  ])("rejects %s", (url, reason) => {
    const r = checkUrl(url);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(reason);
  });
});
