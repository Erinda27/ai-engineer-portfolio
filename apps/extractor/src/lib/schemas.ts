import { z } from "zod";

/** ISO date (YYYY-MM-DD). Models are told to normalise dates to this format. */
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use ISO format YYYY-MM-DD");
const currency = z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter ISO 4217 code, e.g. EUR");

export const invoiceSchema = z
  .object({
    invoiceNumber: z.string().min(1).describe("Invoice identifier as printed"),
    issueDate: isoDate.nullable(),
    dueDate: isoDate.nullable(),
    vendor: z.object({ name: z.string().min(1), email: z.email().nullable(), address: z.string().nullable() }),
    customer: z.object({ name: z.string().min(1), email: z.email().nullable() }).nullable(),
    currency,
    lineItems: z
      .array(
        z.object({
          description: z.string().min(1),
          quantity: z.number().positive(),
          unitPrice: z.number().nonnegative(),
          amount: z.number().nonnegative(),
        }),
      )
      .min(1),
    subtotal: z.number().nonnegative().nullable(),
    tax: z.number().nonnegative().nullable(),
    total: z.number().nonnegative(),
  })
  // Cross-field rule JSON Schema cannot express: drives the validation-retry loop.
  .refine((inv) => inv.subtotal === null || inv.tax === null || Math.abs(inv.subtotal + inv.tax - inv.total) < 0.02, {
    message: "subtotal + tax must equal total",
    path: ["total"],
  });

export const resumeSchema = z.object({
  name: z.string().min(1),
  email: z.email().nullable(),
  phone: z.string().nullable(),
  location: z.string().nullable(),
  headline: z.string().nullable().describe("Current title or one-line summary"),
  skills: z.array(z.string().min(1)).max(50),
  experience: z.array(
    z.object({
      title: z.string().min(1),
      company: z.string().min(1),
      startDate: z.string().nullable().describe("YYYY-MM or YYYY"),
      endDate: z.string().nullable().describe('YYYY-MM, YYYY, or "present"'),
      highlights: z.array(z.string()).max(10),
    }),
  ),
  education: z.array(
    z.object({ institution: z.string().min(1), degree: z.string().nullable(), year: z.string().nullable() }),
  ),
});

export const emailSchema = z.object({
  from: z.object({ name: z.string().nullable(), email: z.email().nullable() }),
  to: z.array(z.string()).min(1),
  subject: z.string(),
  sentAt: z.string().nullable().describe("ISO 8601 date or date-time if present"),
  intent: z.enum(["request", "information", "complaint", "scheduling", "sales", "other"]),
  urgency: z.enum(["low", "medium", "high"]),
  summary: z.string().max(400),
  actionItems: z.array(z.object({ task: z.string().min(1), owner: z.string().nullable(), due: z.string().nullable() })),
});

export const SCHEMAS = {
  invoice: { label: "Invoice", description: "Vendor, dates, line items and totals", schema: invoiceSchema },
  resume: { label: "Résumé", description: "Contact details, skills, experience, education", schema: resumeSchema },
  email: { label: "Email", description: "Sender, intent, urgency, summary and action items", schema: emailSchema },
} as const;

export type SchemaId = keyof typeof SCHEMAS;
export const SCHEMA_IDS = Object.keys(SCHEMAS) as SchemaId[];

export function isSchemaId(value: unknown): value is SchemaId {
  return typeof value === "string" && Object.hasOwn(SCHEMAS, value);
}

export const MAX_INPUT_CHARS = 20_000;
