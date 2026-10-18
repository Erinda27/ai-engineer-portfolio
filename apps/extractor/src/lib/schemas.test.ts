import { describe, expect, it } from "vitest";
import { invoiceSchema, isSchemaId } from "./schemas";

const base = {
  invoiceNumber: "1",
  issueDate: "2026-01-01",
  dueDate: null,
  vendor: { name: "V", email: null, address: null },
  customer: null,
  currency: "EUR",
  lineItems: [{ description: "x", quantity: 1, unitPrice: 10, amount: 10 }],
  subtotal: 10,
  tax: 2,
  total: 12,
};

describe("invoiceSchema", () => {
  it("accepts a consistent invoice", () => {
    expect(invoiceSchema.safeParse(base).success).toBe(true);
  });
  it("rejects totals that don't add up (cross-field refinement)", () => {
    const r = invoiceSchema.safeParse({ ...base, total: 99 });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toMatch(/subtotal \+ tax/);
  });
  it("rejects bad dates, currencies and empty line items", () => {
    expect(invoiceSchema.safeParse({ ...base, issueDate: "01/01/2026" }).success).toBe(false);
    expect(invoiceSchema.safeParse({ ...base, currency: "euro" }).success).toBe(false);
    expect(invoiceSchema.safeParse({ ...base, lineItems: [] }).success).toBe(false);
  });
});

describe("isSchemaId", () => {
  it("guards against prototype keys", () => {
    expect(isSchemaId("invoice")).toBe(true);
    expect(isSchemaId("toString")).toBe(false);
  });
});
