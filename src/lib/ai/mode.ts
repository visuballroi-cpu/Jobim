/**
 * "api"    — the server calls Claude directly (ANTHROPIC_API_KEY is set).
 * "manual" — no API key: the app hands the user a ready prompt to run in their own Claude
 *            subscription and reads the pasted answer back. Same prompts, same validation.
 */
export type AiMode = "api" | "manual";

export function aiMode(): AiMode {
  return process.env.ANTHROPIC_API_KEY ? "api" : "manual";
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
