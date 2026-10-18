import { z } from "zod";

/** How a case's output is graded. */
export const scorerSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("exact"), expected: z.string(), caseSensitive: z.boolean().default(false) }),
  z.object({
    type: z.literal("contains"),
    expected: z.array(z.string().min(1)).min(1).max(20),
    mode: z.enum(["all", "any"]).default("all"),
  }),
  z.object({
    type: z.literal("regex"),
    pattern: z.string().min(1).max(200),
    flags: z
      .string()
      .regex(/^[imsu]*$/)
      .default("i"),
  }),
  z.object({
    type: z.literal("rubric"),
    criteria: z
      .array(z.object({ description: z.string(), keywords: z.array(z.string().min(1)).min(1) }))
      .min(1)
      .max(10),
    passThreshold: z.number().min(0).max(1).default(0.7),
  }),
  z.object({
    type: z.literal("judge"),
    rubric: z.string().min(5).max(1_000),
    passThreshold: z.number().int().min(1).max(5).default(4),
  }),
]);
export type Scorer = z.infer<typeof scorerSchema>;
export type ScorerType = Scorer["type"];

export const caseSchema = z.object({
  id: z
    .string()
    .min(1)
    .max(60)
    .regex(/^[\w-]+$/),
  prompt: z.string().min(1).max(4_000),
  system: z.string().max(2_000).optional(),
  scorer: scorerSchema,
  tags: z.array(z.string().max(30)).max(5).default([]),
});
export type EvalCase = z.infer<typeof caseSchema>;

export const suiteSchema = z
  .object({
    id: z.string().min(1).max(60),
    name: z.string().min(1).max(120),
    description: z.string().max(500).optional(),
    cases: z.array(caseSchema).min(1).max(50),
  })
  .refine((s) => new Set(s.cases.map((c) => c.id)).size === s.cases.length, {
    message: "Case ids must be unique",
    path: ["cases"],
  });
export type EvalSuite = z.infer<typeof suiteSchema>;

/** Models users may pick. Server re-validates against this list. */
export const MODEL_OPTIONS = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"] as const;
export type ModelOption = (typeof MODEL_OPTIONS)[number];
