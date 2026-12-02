import Anthropic from "@anthropic-ai/sdk";

/**
 * Model routing. Change a model here (or via env) — no other code changes needed.
 * - fast:    high-volume work (requirement extraction, company classification, language detection)
 * - writer:  quality writing (resume parsing/tailoring, translation, interview prep, insights)
 * - premium: fallback when writer quality isn't enough
 */
export const MODELS = {
  fast: process.env.MODEL_FAST ?? "claude-haiku-5-5",
  writer: process.env.MODEL_WRITER ?? "claude-sonnet-5-5",
  premium: process.env.MODEL_PREMIUM ?? "claude-opus-5-5",
} as const;

let client: Anthropic | null = null;
export function anthropic() {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}
