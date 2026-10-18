/**
 * Central limits. Vercel serverless functions accept request bodies up to
 * 4.5 MB, so uploads are capped below that; text caps keep prompts bounded.
 */
export const LIMITS = {
  maxFileBytes: 4 * 1024 * 1024,
  maxDocChars: 400_000,
  maxDocuments: 5,
  maxQuestionChars: 2_000,
  topK: 5,
  maxPassageChars: 1_800,
  maxChatBodyBytes: 96 * 1024,
  maxHistoryMessages: 12,
} as const;

export const ACCEPTED_TYPES = {
  "application/pdf": ".pdf",
  "text/plain": ".txt",
  "text/markdown": ".md",
} as const;

export const ACCEPTED_EXTENSIONS = [".pdf", ".txt", ".md", ".markdown"] as const;
