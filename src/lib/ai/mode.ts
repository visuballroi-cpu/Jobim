/**
 * "api"    — the server calls Claude directly (ANTHROPIC_API_KEY is set).
 * "gemini" — the server calls Google Gemini on its free tier (GEMINI_API_KEY is set).
 * "manual" — no key: the app hands the user a ready prompt to run in their own Claude
 *            subscription and reads the pasted answer back. Same prompts, same validation.
 */
export type AiMode = "api" | "gemini" | "manual";

export function aiMode(): AiMode {
  if (process.env.ANTHROPIC_API_KEY) return "api";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return "manual";
}

/**
 * Who does which job, always automatic when a key exists:
 * - the review (score, notes, a fix per line) comes from Claude, falling back to Gemini;
 * - reading an upload and rewriting lines run on Gemini (free), falling back to Claude.
 * Copy-paste ("manual") is only used when no key is set at all.
 */
export function aiModeFor(task: "parse" | "review" | "rewrite"): AiMode {
  const claude = Boolean(process.env.ANTHROPIC_API_KEY);
  const gemini = Boolean(process.env.GEMINI_API_KEY);
  if (task === "review") return claude ? "api" : gemini ? "gemini" : "manual";
  return gemini ? "gemini" : claude ? "api" : "manual";
}

/** Pulls the JSON object out of a pasted model answer (tolerates ```json fences and surrounding prose). */
export function extractJson(pasted: string): unknown {
  const fenced = pasted.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : pasted;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON found in the pasted answer.");
  return JSON.parse(body.slice(start, end + 1));
}
