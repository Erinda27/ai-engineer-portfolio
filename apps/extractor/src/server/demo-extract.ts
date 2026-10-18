import type { DemoResponder } from "@portfolio/ai/server";
import type { SchemaId } from "@/lib/schemas";

/**
 * Rule-based extractors used in demo mode (no API key). They are honest
 * heuristics, good on the bundled samples and similar text, and their output
 * still goes through the same Zod validation as Claude's.
 */

const MONTHS: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

export function toIsoDate(raw: string | undefined): string | null {
  if (!raw) return null;
  const iso = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  const dmy = raw.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})/);
  if (dmy && MONTHS[dmy[2]!.toLowerCase()])
    return `${dmy[3]}-${MONTHS[dmy[2]!.toLowerCase()]}-${dmy[1]!.padStart(2, "0")}`;
  const mdy = raw.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (mdy && MONTHS[mdy[1]!.toLowerCase()])
    return `${mdy[3]}-${MONTHS[mdy[1]!.toLowerCase()]}-${mdy[2]!.padStart(2, "0")}`;
  return null;
}

const num = (s: string | undefined) => (s ? Number(s.replace(/,/g, "")) : NaN);
const emailRe = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;

export function demoInvoice(text: string) {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const money = "(\\d{1,3}(?:,\\d{3})*(?:\\.\\d{2})?)";
  const find = (label: string) => num(text.match(new RegExp(`(?<![a-z])${label}[^\\d\\n]*${money}`, "i"))?.[1]);
  const items = [...text.matchAll(new RegExp(`^\\s*(.+?)\\s{2,}(\\d+)\\s+${money}\\s+${money}\\s*$`, "gm"))].map(
    (m) => ({
      description: m[1]!.trim(),
      quantity: Number(m[2]),
      unitPrice: num(m[3]),
      amount: num(m[4]),
    }),
  );
  const subtotal = find("subtotal");
  const tax = find("(?:vat|tax)(?:\\s*\\(\\d+%\\))?");
  const total = find("total(?: due)?");
  const billTo = text.match(/bill(?:ed)? to:?\s*(.+)/i)?.[1] ?? "";
  return {
    invoiceNumber: text.match(/invoice\s*(?:no\.?|number|#)\s*:?\s*([A-Z0-9-]+)/i)?.[1] ?? "unknown",
    issueDate: toIsoDate(text.match(/(?:issue|invoice) date:?\s*(.+)/i)?.[1]),
    dueDate: toIsoDate(text.match(/due date:?\s*(.+)/i)?.[1]),
    vendor: {
      name: lines[0] ?? "unknown",
      email: lines.slice(0, 5).join(" ").match(emailRe)?.[0] ?? null,
      address: lines[1] ?? null,
    },
    customer: billTo ? { name: billTo.replace(/\(.*\)/, "").trim(), email: billTo.match(emailRe)?.[0] ?? null } : null,
    currency:
      text.match(/\b(EUR|USD|GBP|CHF|JPY|CAD|AUD)\b/)?.[1] ??
      (text.includes("€") ? "EUR" : text.includes("£") ? "GBP" : "USD"),
    lineItems: items,
    subtotal: Number.isFinite(subtotal) ? subtotal : null,
    tax: Number.isFinite(tax) ? tax : null,
    total: Number.isFinite(total) ? total : 0,
  };
}

export function demoResume(text: string) {
  const lines = text.split("\n").map((l) => l.trim());
  const section = (name: string) => {
    const start = lines.findIndex((l) => l.toUpperCase() === name);
    if (start === -1) return [];
    const rest = lines.slice(start + 1);
    const end = rest.findIndex((l) => /^[A-Z][A-Z ]{3,}$/.test(l));
    return rest.slice(0, end === -1 ? undefined : end).filter(Boolean);
  };
  const experience: Array<{
    title: string;
    company: string;
    startDate: string | null;
    endDate: string | null;
    highlights: string[];
  }> = [];
  for (const line of section("EXPERIENCE")) {
    const m = line.match(/^(.+?),\s*(.+?)\s*\((\d{4})\s*[–-]\s*(\d{4}|present)\)/i);
    if (m)
      experience.push({ title: m[1]!, company: m[2]!, startDate: m[3]!, endDate: m[4]!.toLowerCase(), highlights: [] });
    else if (/^[-•]/.test(line) && experience.length) experience.at(-1)!.highlights.push(line.replace(/^[-•]\s*/, ""));
  }
  const headerLine = lines[1] ?? "";
  return {
    name: lines[0] || "unknown",
    email: text.match(emailRe)?.[0] ?? null,
    phone: text.match(/\+?\d[\d\s()-]{7,}\d/)?.[0]?.trim() ?? null,
    location: headerLine.split("·")[1]?.trim() ?? null,
    headline: headerLine.split("·")[0]?.trim() || null,
    skills: section("SKILLS")
      .join(",")
      .split(/,\s*/)
      .map((s) => s.trim())
      .filter(Boolean),
    experience,
    education: section("EDUCATION").map((l) => {
      const m = l.match(/^(.+?),\s*(.+?),\s*(\d{4})$/);
      return m ? { degree: m[1]!, institution: m[2]!, year: m[3]! } : { institution: l, degree: null, year: null };
    }),
  };
}

export function demoEmail(text: string) {
  const header = (name: string) => text.match(new RegExp(`^${name}:\\s*(.+)$`, "im"))?.[1]?.trim() ?? "";
  const from = header("From");
  const body = text
    .split(/\n\s*\n/)
    .slice(1)
    .join("\n\n");
  const subject = header("Subject");
  const actionItems = (body.match(/[^.!?\n]*(?:could you|please|can you|need to)[^.!?]*[.!?]/gi) ?? []).map((s) => {
    const owner = s.trim().match(/^([A-Z][a-z]+|Ops team),/)?.[1] ?? null;
    return {
      task: s.trim().replace(/^[A-Z][a-z]+( team)?,\s*/, ""),
      owner,
      due: s.match(/\b(today|tomorrow|by \w+day)\b/i)?.[1] ?? null,
    };
  });
  const urgent = /urgent|asap|immediately|by (monday|tuesday|wednesday|thursday|friday)/i.test(text);
  const sentence =
    body
      .replace(/\s+/g, " ")
      .match(/[^.!?]+[.!?]/g)?.[1]
      ?.trim() ?? body.slice(0, 200);
  return {
    from: { name: from.replace(/<.*>/, "").trim() || null, email: from.match(emailRe)?.[0] ?? null },
    to: header("To").split(/,\s*/).filter(Boolean),
    subject,
    sentAt: header("Date") ? new Date(header("Date")).toISOString() : null,
    intent: actionItems.length ? "request" : /complain|unacceptable/i.test(text) ? "complaint" : "information",
    urgency: urgent ? "high" : actionItems.length ? "medium" : "low",
    summary: `${subject.replace(/^urgent:\s*/i, "")}. ${sentence}`.slice(0, 400),
    actionItems,
  };
}

const EXTRACTORS: Record<SchemaId, (text: string) => unknown> = {
  invoice: demoInvoice,
  resume: demoResume,
  email: demoEmail,
};

/** Demo "model": reads the schema id from the instructions and runs the matching heuristic. */
export const extractorDemoResponder: DemoResponder = ({ systemText, prompt }) => {
  const id = (systemText.match(/Schema id: (\w+)/)?.[1] ?? "email") as SchemaId;
  const firstUser = prompt.find((m) => m.role === "user");
  const raw =
    firstUser && firstUser.role === "user"
      ? firstUser.content.map((p) => (p.type === "text" ? p.text : "")).join("")
      : "";
  const input = raw.match(/<untrusted_content[^>]*>\n([\s\S]*)\n<\/untrusted_content>/)?.[1] ?? raw;
  return { text: JSON.stringify(EXTRACTORS[id](input)) };
};
