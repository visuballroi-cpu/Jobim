import { extractText } from "unpdf";
import mammoth from "mammoth";
import { z } from "zod/v4";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropic, MODELS } from "@/lib/ai/models";
import { extractJson } from "@/lib/ai/mode";
import { CritiqueSchema, ParseResultSchema, type Critique, type ParseResult } from "./schema";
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

Output the resume in English (translate faithfully if the source is in another language; do not translate names of companies, products or technologies).`;

/** API mode: Claude is called from the server. */
export async function parseResume(rawText: string): Promise<ParseResult> {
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

export function buildReviewPrompt(resumeText: string): string {
  const schema = JSON.stringify(z.toJSONSchema(CritiqueSchema), null, 1);
  return `${REVIEW_SYSTEM}

Review the resume below. Return ONLY one JSON object inside a single \`\`\`json code block, with no other text, matching this JSON Schema exactly:

${schema}

<resume>
${resumeText}
</resume>`;
}

export async function reviewResume(resumeText: string): Promise<Critique> {
  const msg = await anthropic().messages.parse({
    model: MODELS.writer,
    max_tokens: 6000,
    system: REVIEW_SYSTEM,
    messages: [{ role: "user", content: `<resume>\n${resumeText}\n</resume>` }],
    output_config: { format: zodOutputFormat(CritiqueSchema) },
  });
  if (!msg.parsed_output) throw new Error("Model did not return a valid review");
  return msg.parsed_output;
}
