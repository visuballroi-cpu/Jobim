import { extractText } from "unpdf";
import mammoth from "mammoth";
import { z } from "zod/v4";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropic, MODELS } from "@/lib/ai/models";
import { aiModeFor, extractJson } from "@/lib/ai/mode";
import { geminiJson } from "@/lib/ai/gemini";
import { CritiqueSchema, ParseResultSchema, RewriteSchema, RoleSuggestionSchema, type Critique, type ParseResult, type Rewrite, type RoleSuggestion } from "./schema";
import type { ZodType } from "zod/v4";

export async function fileToText(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) {
    const { text } = await extractText(buf, { mergePages: true });
    return text;
  }
  if (name.endsWith(".docx")) {
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
    return value;
  }
  throw new Error("Unsupported file type — upload a PDF or DOCX");
}

const SYSTEM = `You convert a resume into structured data for a job-search assistant.

HONESTY RULES — these override everything else:
- Extract only what the resume says. Never add, infer, upgrade or embellish skills, tools, titles, seniority, years or achievements.
- If a skill level or number of years is not stated or directly derivable from dates, use null.
- Every fact must quote its supporting phrase from the resume in "evidence".
- The critique may suggest rewording, reordering and formatting. When something is missing, the suggestion asks the user to add it if it is true — it never invents content.

BULLET REWRITES (critique.bullets):
- For every experience bullet that could be stronger, write an improved version. Skip bullets that are already strong.
- Start with a strong action verb, lead with the outcome, keep it to one or two lines, cut filler words.
- Use only facts present in the resume. Never add a number, tool, team size, scope or result that isn't written there.
- Where a number would make it stronger but isn't in the resume, insert a placeholder in square brackets such as [number], [team size] or [%] and set needsInput to true.
- Copy "original" exactly as it appears in the resume, so it can be matched and replaced.

ISSUES (critique.issues):
- When an issue is about specific existing text (the summary, a role description or a bullet), you MUST copy that text exactly into "original" and put a ready-to-use fixed version in "rewrite". Never leave these empty for such issues.
- When it's about something missing, leave "original" empty and put a short draft in "rewrite" built only from the resume, with [placeholders] for anything the user must supply.
- Don't repeat a bullet that already has an entry in critique.bullets.

Output the resume in English (translate faithfully if the source is in another language; do not translate names of companies, products or technologies).`;

/** API mode: Claude is called from the server. */
export async function parseResume(rawText: string): Promise<ParseResult> {
  if (aiModeFor("parse") === "gemini") return geminiJson(buildParsePrompt(rawText), ParseResultSchema);
  const msg = await anthropic().messages.parse({
    model: MODELS.writer,
    max_tokens: 8000,
    system: SYSTEM,
    messages: [{ role: "user", content: `<resume>\n${rawText}\n</resume>` }],
    output_config: { format: zodOutputFormat(ParseResultSchema) },
  });
  if (!msg.parsed_output) throw new Error("Model did not return a valid structure");
  return msg.parsed_output;
}

/** Manual mode: a self-contained prompt the user runs in their own Claude chat. */
export function buildParsePrompt(rawText: string): string {
  const schema = JSON.stringify(z.toJSONSchema(ParseResultSchema), null, 1);
  return `${SYSTEM}

Return ONLY one JSON object inside a single \`\`\`json code block, with no other text. It must match this JSON Schema exactly (every field present; use null or [] when the resume has nothing for it):

${schema}

<resume>
${rawText}
</resume>`;
}

/** Manual mode: validate a pasted model answer against a schema. Throws a readable error. */
export function readPasted<T>(pasted: string, schema: ZodType<T>): T {
  if (/HONESTY RULES|<resume>|"\$schema"/.test(pasted)) {
    throw new Error(
      "This is the prompt itself, not Claude's answer. Paste it into a new Claude chat, send it, wait for the reply, then copy Claude's reply here.",
    );
  }
  let json: unknown;
  try {
    json = extractJson(pasted);
  } catch (e) {
    throw new Error(`Couldn't read the answer as JSON: ${(e as Error).message} Copy Claude's whole reply, including the code block.`);
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    const where = result.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("; ");
    throw new Error(`The answer is missing or has wrong fields (${where}). Ask Claude to "return the full JSON matching the schema" and paste again.`);
  }
  return result.data;
}

export const readPastedParse = (pasted: string): ParseResult => readPasted(pasted, ParseResultSchema);

/* ---------- Review only (re-run the critique on the current resume, no upload needed) ---------- */

const REVIEW_SYSTEM = SYSTEM.replace("You convert a resume into structured data for a job-search assistant.", "You review a resume for a job-search assistant.");

const roleNote = (role?: string) =>
  role?.trim()
    ? `\n\nTARGET ROLE: the owner is aiming this version at "${role.trim()}". Judge and rewrite for that role: put the most relevant true experience first and use that role's vocabulary only where it honestly describes what the owner did. Never add a skill, tool or duty for the role that the resume doesn't show; when something important for the role is missing, say so as an issue and ask the owner whether it's true.`
    : "";

export function buildReviewPrompt(resumeText: string, targetRole?: string): string {
  const schema = JSON.stringify(z.toJSONSchema(CritiqueSchema), null, 1);
  return `${REVIEW_SYSTEM}${roleNote(targetRole)}

Review the resume below. Return ONLY one JSON object inside a single \`\`\`json code block, with no other text, matching this JSON Schema exactly:

${schema}

<resume>
${resumeText}
</resume>`;
}

export async function reviewResume(resumeText: string, targetRole?: string): Promise<Critique> {
  if (aiModeFor("review") === "gemini") return geminiJson(buildReviewPrompt(resumeText, targetRole), CritiqueSchema);
  const msg = await anthropic().messages.parse({
    model: MODELS.writer,
    max_tokens: 6000,
    system: REVIEW_SYSTEM + roleNote(targetRole),
    messages: [{ role: "user", content: `<resume>\n${resumeText}\n</resume>` }],
    output_config: { format: zodOutputFormat(CritiqueSchema) },
  });
  if (!msg.parsed_output) throw new Error("Model did not return a valid review");
  return msg.parsed_output;
}

const REWRITE_SYSTEM = `You rewrite specific lines of a resume, following the owner's own notes.

HONESTY RULES — these override everything else:
- Use only facts that appear in the resume or in the owner's note for that line. The note is the owner describing their own experience, so you may use what it states, and nothing beyond it.
- Never add a number, tool, team size, scope, title or result that isn't in the resume or the note. Where a figure would help and neither has it, write a placeholder such as [number] or [%].
- If the note asks for something that would require inventing facts, do what you honestly can and say so in "why".

STYLE: one or two lines per bullet, strong action verb, outcome first, no filler. English. Follow the note's wishes on tone, length and emphasis.`;

export type RewriteRequest = { id: string; original: string; suggestion: string; issue: string; note: string };

function rewriteBody(resumeText: string, items: RewriteRequest[]) {
  return `<resume>
${resumeText}
</resume>

<lines>
${JSON.stringify(items, null, 1)}
</lines>

For each line: "original" is the current text (empty if it doesn't exist yet), "issue" is what a reviewer flagged, "suggestion" is the reviewer's draft, and "note" is what the owner wants. Write the new text for every line.`;
}

export function buildRewritePrompt(resumeText: string, items: RewriteRequest[], targetRole?: string): string {
  const schema = JSON.stringify(z.toJSONSchema(RewriteSchema), null, 1);
  return `${REWRITE_SYSTEM}${roleNote(targetRole)}

Return ONLY one JSON object inside a single \`\`\`json code block, with no other text, matching this JSON Schema exactly:

${schema}

${rewriteBody(resumeText, items)}`;
}

export async function rewriteLines(resumeText: string, items: RewriteRequest[], targetRole?: string): Promise<Rewrite> {
  if (aiModeFor("rewrite") === "gemini") return geminiJson(buildRewritePrompt(resumeText, items, targetRole), RewriteSchema, "quick");
  const msg = await anthropic().messages.parse({
    model: MODELS.writer,
    max_tokens: 4000,
    system: REWRITE_SYSTEM + roleNote(targetRole),
    messages: [{ role: "user", content: rewriteBody(resumeText, items) }],
    output_config: { format: zodOutputFormat(RewriteSchema) },
  });
  if (!msg.parsed_output) throw new Error("Model did not return valid rewrites");
  return msg.parsed_output;
}

/* ---------- Similar roles to search for ---------- */

const ROLES_SYSTEM = `You suggest job titles to search for in Israel, based only on the experience in a resume.

HONESTY RULES — these override everything else:
- Suggest only roles the experience in the resume genuinely qualifies the owner for today. No stretch roles that need skills the resume doesn't show.
- Keep the seniority the resume supports: don't jump from team lead to director.
- Each "why" must point to something specific that is actually in the resume.`;

function rolesBody(resumeText: string, current: string[]) {
  return `<resume>
${resumeText}
</resume>

The owner already searches for: ${current.length ? current.join(", ") : "nothing yet"}.
Suggest adjacent titles that would find more relevant postings, including common alternative names for the same job.`;
}

export async function suggestRoles(resumeText: string, current: string[]): Promise<RoleSuggestion> {
  const mode = aiModeFor("rewrite");
  if (mode === "gemini") {
    const schema = JSON.stringify(z.toJSONSchema(RoleSuggestionSchema), null, 1);
    return geminiJson(
      `${ROLES_SYSTEM}\n\nReturn ONLY one JSON object inside a single \`\`\`json code block, matching this JSON Schema exactly:\n\n${schema}\n\n${rolesBody(resumeText, current)}`,
      RoleSuggestionSchema,
      "quick",
    );
  }
  if (mode === "manual") throw new Error("Role suggestions need an AI key. Add GEMINI_API_KEY in Vercel.");
  const msg = await anthropic().messages.parse({
    model: MODELS.fast,
    max_tokens: 1500,
    system: ROLES_SYSTEM,
    messages: [{ role: "user", content: rolesBody(resumeText, current) }],
    output_config: { format: zodOutputFormat(RoleSuggestionSchema) },
  });
  if (!msg.parsed_output) throw new Error("Model did not return role suggestions");
  return msg.parsed_output;
}
