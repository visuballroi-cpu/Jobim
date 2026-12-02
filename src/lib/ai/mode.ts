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
 * Who does which job. The review (scores, notes, what to fix) always comes from Claude:
 * through the API if there's a key, otherwise by copy-paste in the user's own Claude.
 * Reading an upload and rewriting lines can run on Gemini automatically.
 */
export function aiModeFor(task: "parse" | "review" | "rewrite"): AiMode {
  if (task === "review") return process.env.ANTHROPIC_API_KEY ? "api" : "manual";
  return aiMode();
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
