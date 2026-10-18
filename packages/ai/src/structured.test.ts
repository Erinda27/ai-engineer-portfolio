import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createDemoModel } from "./demo-model";
import { generateValidatedJson } from "./structured";

const schema = z.object({ total: z.number().nonnegative(), currency: z.string().length(3) });

describe("generateValidatedJson", () => {
  it("returns validated data on the first try", async () => {
    const model = createDemoModel(() => ({ text: '{"total": 12.5, "currency": "EUR"}' }), { chunkDelayMs: 0 });
    const r = await generateValidatedJson({ model, schema, instructions: "Extract.", prompt: "x" });
    expect(r).toMatchObject({ ok: true, data: { total: 12.5, currency: "EUR" } });
    expect(r.attempts).toHaveLength(1);
  });

  it("retries with validation feedback until valid", async () => {
    const outputs = [
      'Sure! ```json\n{"total": "12.5", "currency": "EURO"}\n```',
      "not json",
      '{"total": 12.5, "currency": "EUR"}',
    ];
    let call = 0;
    const seenFeedback: string[] = [];
    const model = createDemoModel(
      ({ lastUserText }) => {
        seenFeedback.push(lastUserText);
        return { text: outputs[call++]! };
      },
      { chunkDelayMs: 0 },
    );
    const r = await generateValidatedJson({ model, schema, instructions: "Extract.", prompt: "invoice text" });
    expect(r.ok).toBe(true);
    expect(r.attempts.map((a) => a.ok)).toEqual([false, false, true]);
    expect(r.attempts[0]!.errors.join(" ")).toMatch(/total/);
    expect(r.attempts[0]!.errors.join(" ")).toMatch(/currency/);
    expect(seenFeedback[1]).toMatch(/failed validation/);
    expect(r.usage.outputTokens).toBeGreaterThan(0);
  });

  it("gives up after maxAttempts and reports why", async () => {
    const model = createDemoModel(() => ({ text: '{"total": -1, "currency": "EUR"}' }), { chunkDelayMs: 0 });
    const r = await generateValidatedJson({ model, schema, instructions: "Extract.", prompt: "x", maxAttempts: 2 });
    expect(r.ok).toBe(false);
    expect(r.data).toBeUndefined();
    expect(r.attempts).toHaveLength(2);
    expect(r.lastOutput).toContain("-1");
  });

  it("includes the JSON schema in the instructions", async () => {
    let system = "";
    const model = createDemoModel(
      ({ systemText }) => {
        system = systemText;
        return { text: '{"total": 1, "currency": "USD"}' };
      },
      { chunkDelayMs: 0 },
    );
    await generateValidatedJson({ model, schema, instructions: "Extract.", prompt: "x" });
    expect(system).toContain('"currency"');
  });
});
