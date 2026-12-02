import type { ZodType } from "zod/v4";
import { extractJson } from "./mode";

/**
 * Google Gemini over REST, used when GEMINI_API_KEY is set (free tier works).
 * It gets the same self-contained prompts as manual mode (instructions + JSON Schema),
 * and its answer goes through the same zod validation, so honesty rules are identical.
 *
 * Every call has a time limit: a model that hangs is dropped and the next one is tried,
 * so the user never waits minutes for a small edit.
 */
export type GeminiTask = "quick" | "thorough";

const MODELS: Record<GeminiTask, string[]> = {
  // Small rewrites: lite models answer in seconds.
  quick: ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-3.8-flash", "gemini-2.5-flash"],
  // Reading a whole resume or reviewing it: a full Flash model, thinking kept low.
  thorough: ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-2.5-flash", "gemini-3.5-flash-lite"],
};
const PER_CALL_MS: Record<GeminiTask, number> = { quick: 25_000, thorough: 60_000 };
const TOTAL_MS: Record<GeminiTask, number> = { quick: 60_000, thorough: 150_000 };

const isBusy = (status: number, message = "") => status === 429 || status >= 500 || /high demand|overloaded|unavailable|quota|exhausted/i.test(message);
const isMissing = (status: number, message = "") => status === 404 || (status === 400 && /model/i.test(message) && !/thinking/i.test(message));
const isLite = (model: string) => /lite/.test(model);

type Result = { status: number; text?: string; message?: string };

async function generate(model: string, prompt: string, timeoutMs: number, lowThinking: boolean): Promise<Result> {
  const generationConfig: Record<string, unknown> = { temperature: 0.2 };
  if (lowThinking && !isLite(model)) generationConfig.thinkingConfig = { thinkingLevel: "low" };
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { status: res.status, message: body?.error?.message ?? res.statusText };
    const text = (body?.candidates?.[0]?.content?.parts ?? [])
      .filter((p: { thought?: boolean }) => !p.thought)
      .map((p: { text?: string }) => p.text ?? "")
      .join("");
    return { status: 200, text };
  } catch (e) {
    const timedOut = (e as Error).name === "TimeoutError" || (e as Error).name === "AbortError";
    return { status: timedOut ? 504 : 502, message: timedOut ? `${model} took too long` : (e as Error).message };
  }
}

/** One model call; if the thinking setting is rejected, retry once without it. */
async function call(model: string, prompt: string, timeoutMs: number): Promise<Result> {
  const r = await generate(model, prompt, timeoutMs, true);
  if (r.status === 400 && /thinking/i.test(r.message ?? "")) return generate(model, prompt, timeoutMs, false);
  return r;
}

function validate<T>(text: string, schema: ZodType<T>): { ok: true; value: T } | { ok: false; why: string } {
  let json: unknown;
  try {
    json = extractJson(text);
  } catch (e) {
    return { ok: false, why: (e as Error).message };
  }
  const r = schema.safeParse(json);
  if (r.success) return { ok: true, value: r.data };
  return { ok: false, why: r.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ") };
}

export async function geminiJson<T>(prompt: string, schema: ZodType<T>, task: GeminiTask = "thorough"): Promise<T> {
  const deadline = Date.now() + TOTAL_MS[task];
  const models = [...new Set([process.env.GEMINI_MODEL, ...MODELS[task]].filter(Boolean) as string[])];
  let lastError = "";
  let allBusy = true;

  for (const model of models) {
    const left = deadline - Date.now();
    if (left < 5_000) break;
    const started = Date.now();
    const r = await call(model, prompt, Math.min(PER_CALL_MS[task], left));
    console.info(`[gemini] ${model} ${r.status} in ${Date.now() - started}ms`);

    if (r.status !== 200) {
      lastError = r.message ?? `status ${r.status}`;
      if (isMissing(r.status, r.message)) {
        allBusy = false;
        continue;
      }
      if (isBusy(r.status, r.message)) continue;
      throw new Error(lastError);
    }

    let v = validate(r.text ?? "", schema);
    if (!v.ok && deadline - Date.now() > 5_000) {
      // One retry on the same model, telling it exactly what was wrong.
      const again = await call(
        model,
        `${prompt}\n\nYour previous answer was invalid (${v.why}). Return the full JSON object again, matching the schema exactly.`,
        Math.min(PER_CALL_MS[task], deadline - Date.now()),
      );
      if (again.status === 200) v = validate(again.text ?? "", schema);
    }
    if (v.ok) return v.value;
    lastError = `The AI answer didn't match the expected format: ${v.why}`;
    allBusy = false;
  }

  throw new Error(
    allBusy ? "The free AI service is busy or slow right now. Wait a minute and try again." : `The AI service didn't respond properly: ${lastError}`,
  );
}
