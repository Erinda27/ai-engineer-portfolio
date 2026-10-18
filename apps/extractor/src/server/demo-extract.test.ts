import { describe, expect, it } from "vitest";
import { SAMPLES } from "@/lib/samples";
import { SCHEMAS, SCHEMA_IDS } from "@/lib/schemas";
import { demoEmail, demoInvoice, demoResume, toIsoDate } from "./demo-extract";

describe("demo heuristics", () => {
  it.each(SCHEMA_IDS)("produce schema-valid output for the %s sample", (id) => {
    const extractor = { invoice: demoInvoice, resume: demoResume, email: demoEmail }[id];
    const result = SCHEMAS[id].schema.safeParse(extractor(SAMPLES[id]));
    if (!result.success) throw new Error(JSON.stringify(result.error.issues, null, 2));
  });

  it("extracts invoice line items and totals", () => {
    const inv = demoInvoice(SAMPLES.invoice);
    expect(inv).toMatchObject({
      invoiceNumber: "INV-2026-0142",
      issueDate: "2026-10-03",
      currency: "GBP",
      total: 2232,
    });
    expect(inv.lineItems).toHaveLength(3);
    expect(inv.lineItems[2]).toEqual({
      description: "Social media templates",
      quantity: 6,
      unitPrice: 35,
      amount: 210,
    });
  });

  it("flags the sample email as urgent with action items", () => {
    const email = demoEmail(SAMPLES.email);
    expect(email.urgency).toBe("high");
    expect(email.actionItems.length).toBeGreaterThanOrEqual(2);
    expect(email.from.email).toBe("priya.shah@acme.example");
  });

  it("normalises dates", () => {
    expect(toIsoDate("3 October 2026")).toBe("2026-10-03");
    expect(toIsoDate("Oct 3, 2026")).toBe("2026-10-03");
    expect(toIsoDate("2026-01-09")).toBe("2026-01-09");
    expect(toIsoDate("soon")).toBeNull();
  });
});
