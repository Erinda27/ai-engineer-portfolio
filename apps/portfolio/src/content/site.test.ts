import { describe, expect, it } from "vitest";
import { projects, site } from "./site";

describe("site content", () => {
  it("lists every app with a unique slug and repo path", () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const p of projects) expect(p.repoPath).toBe(`apps/${p.slug}`);
  });
  it("has a valid site URL", () => {
    expect(() => new URL(site.url)).not.toThrow();
  });
});
