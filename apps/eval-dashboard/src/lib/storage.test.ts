import { describe, expect, it } from "vitest";
import { MAX_RUNS, createRunStore, parseRunsFile } from "./storage";
import type { EvalRun } from "./types";

const run = (id: string): EvalRun => ({
  id,
  suiteId: "s",
  suiteName: "S",
  model: "m",
  mode: "demo",
  startedAt: "2026-01-01",
  results: [],
});

function memoryStorage() {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), map };
}

describe("run store", () => {
  it("round-trips and caps history", () => {
    const storage = memoryStorage();
    const store = createRunStore(storage);
    store.save(Array.from({ length: MAX_RUNS + 5 }, (_, i) => run(`r${i}`)));
    const loaded = store.load();
    expect(loaded).toHaveLength(MAX_RUNS);
    expect(loaded[0]!.id).toBe("r5");
  });

  it("survives corrupted or unavailable storage", () => {
    const storage = memoryStorage();
    storage.map.set("eval-dashboard:runs:v1", "{not json");
    expect(createRunStore(storage).load()).toEqual([]);
    expect(createRunStore(undefined).load()).toEqual([]);
    const throwing = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(() => createRunStore(throwing).save([run("a")])).not.toThrow();
  });

  it("imports only valid runs", () => {
    expect(parseRunsFile(JSON.stringify([run("a"), { bogus: true }]))).toHaveLength(1);
  });
});
