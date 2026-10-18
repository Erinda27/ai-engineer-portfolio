import { AppError } from "@portfolio/ai/server";
import type { ModelMessage } from "ai";
import { z } from "zod";
import { LIMITS } from "@/lib/limits";
import { formatContext, passageSchema, type Passage } from "@/lib/prompt";

const uiMessageSchema = z.object({
  id: z.string().optional(),
  role: z.enum(["user", "assistant"]),
  parts: z.array(z.looseObject({ type: z.string() })).max(50),
});

export const chatBodySchema = z.object({
  messages: z.array(uiMessageSchema).min(1).max(100),
  passages: z.array(passageSchema).max(LIMITS.topK).default([]),
});
export type ChatBody = z.infer<typeof chatBodySchema>;

function textOf(parts: Array<{ type: string; text?: unknown }>): string {
  return parts
    .filter((p) => p.type === "text" && typeof p.text === "string")
    .map((p) => p.text as string)
    .join("");
}

/**
 * Turn the client's UI messages into model messages. Only text survives:
 * client-supplied tool or data parts are dropped, so a crafted request cannot
 * smuggle fake tool results into the prompt. The newest question is paired
 * with freshly retrieved, fenced passages.
 */
export function buildModelMessages(body: ChatBody): {
  messages: ModelMessage[];
  question: string;
  passages: Passage[];
} {
  const history = body.messages.slice(-LIMITS.maxHistoryMessages);
  const last = history.at(-1);
  if (!last || last.role !== "user") throw new AppError("bad_request", "The last message must be from the user.", 400);

  const question = textOf(last.parts).trim();
  if (!question) throw new AppError("bad_request", "Please type a question.", 400);
  if (question.length > LIMITS.maxQuestionChars) {
    throw new AppError("payload_too_large", `Questions are limited to ${LIMITS.maxQuestionChars} characters.`, 413);
  }

  const messages: ModelMessage[] = history.slice(0, -1).flatMap((m): ModelMessage[] => {
    const text = textOf(m.parts).trim();
    return text ? [{ role: m.role, content: text.slice(0, 4_000) }] : [];
  });
  messages.push({
    role: "user",
    content: `Document passages:\n${formatContext(body.passages)}\n\nQuestion: ${question}`,
  });
  return { messages, question, passages: body.passages };
}
