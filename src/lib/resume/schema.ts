import { z } from "zod/v4";

/** Subset of the JSON Resume schema (https://jsonresume.org/schema) — the canonical resume data format. */
export const ResumeSchema = z.object({
  basics: z.object({
    name: z.string(),
    label: z.string().nullable(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    summary: z.string().nullable(),
    location: z.object({ city: z.string().nullable(), countryCode: z.string().nullable() }).nullable(),
    profiles: z.array(z.object({ network: z.string(), url: z.string() })),
  }),
  work: z.array(
    z.object({
      name: z.string(),
      position: z.string(),
      startDate: z.string().nullable().describe("YYYY-MM or YYYY"),
      endDate: z.string().nullable().describe("YYYY-MM, YYYY, or null if current"),
      summary: z.string().nullable(),
      highlights: z.array(z.string()),
    }),
  ),
  education: z.array(
    z.object({
      institution: z.string(),
      area: z.string().nullable(),
      studyType: z.string().nullable(),
      startDate: z.string().nullable(),
      endDate: z.string().nullable(),
    }),
  ),
  skills: z.array(z.object({ name: z.string(), keywords: z.array(z.string()) })),
  certificates: z.array(z.object({ name: z.string(), issuer: z.string().nullable(), date: z.string().nullable() })),
  languages: z.array(z.object({ language: z.string(), fluency: z.string().nullable() })),
  projects: z.array(z.object({ name: z.string(), description: z.string().nullable(), highlights: z.array(z.string()) })),
});
export type Resume = z.infer<typeof ResumeSchema>;

export const FactSchema = z.object({
  kind: z.enum(["skill", "tool", "experience", "education", "certification", "language", "achievement", "project"]),
  label: z.string(),
  level: z.enum(["familiar", "working", "expert"]).nullable().describe("Only if the resume states or clearly implies it; otherwise null"),
  years: z.number().nullable().describe("Only if derivable from dates in the resume; otherwise null"),
  evidence: z.string().describe("The exact phrase from the resume that supports this fact"),
});
export type Fact = z.infer<typeof FactSchema>;

export const CritiqueSchema = z.object({
  score: z.number().int().min(0).max(100),
  strengths: z.array(z.string()),
  issues: z.array(
    z.object({
      severity: z.enum(["high", "medium", "low"]),
      area: z.string(),
      problem: z.string(),
      suggestion: z.string().describe("A concrete fix that uses only information already in the resume, or asks the user for missing info"),
      original: z.string().default("").describe("If the issue is about specific existing text (the summary, a description or a bullet), that text copied exactly. Empty if it's about something missing"),
      rewrite: z.string().default("").describe("A ready-to-use fixed version of `original`, or a draft of the missing text. Only facts from the resume; missing figures as [placeholders]. Empty if not applicable"),
    }),
  ),
  bullets: z
    .array(
      z.object({
        role: z.string().describe("Job title and company the bullet belongs to"),
        original: z.string().describe("The bullet exactly as written in the resume"),
        improved: z.string().describe("The rewritten bullet. Uses only facts already in the resume; any missing number is a placeholder like [number]"),
        why: z.string().describe("One short sentence: what the rewrite fixes"),
        needsInput: z.boolean().describe("true if `improved` contains a [placeholder] the user must fill in"),
      }),
    )
    .default([])
    .describe("A rewrite for every experience bullet that could be stronger. Skip bullets that are already strong."),
  gaps: z
    .array(z.object({ requirement: z.string(), status: z.enum(["missing", "partial"]), advice: z.string() }))
    .optional()
    .describe("Leave out. Filled by tailoring."),
});
export type Critique = z.infer<typeof CritiqueSchema>;

/** Rewrites of specific lines, following the user's own notes. */
export const RewriteSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().describe("The id of the line, copied from the request"),
      original: z.string().default("").describe("The existing resume text this line replaces, copied character for character. Keep the given one. If none was given but the fix rewrites existing text (the summary, a description or a bullet), find that text in the resume and copy it. Empty only for brand-new text"),
      rewrite: z.string().describe("The new text for the line"),
      why: z.string().describe("One short sentence on what changed"),
    }),
  ),
});
export type Rewrite = z.infer<typeof RewriteSchema>;

export const ParseResultSchema = z.object({
  resume: ResumeSchema,
  facts: z.array(FactSchema),
  critique: CritiqueSchema,
  sourceLanguage: z.string().describe("ISO code of the uploaded resume's language"),
});
export type ParseResult = z.infer<typeof ParseResultSchema>;

/** Job titles the owner's real experience fits, for searching. */
export const RoleSuggestionSchema = z.object({
  roles: z
    .array(
      z.object({
        title: z.string().describe("The job title in English, as it appears on job boards"),
        titleHe: z.string().describe("The same title as Israeli job boards write it in Hebrew"),
        why: z.string().describe("One short sentence tying it to specific experience in the resume"),
      }),
    )
    .describe("6 to 8 titles, closest fit first. Do not repeat titles the owner already searches for."),
});
export type RoleSuggestion = z.infer<typeof RoleSuggestionSchema>;
