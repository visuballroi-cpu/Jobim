import type { ZodType } from "zod/v4";
import { extractJson } from "./mode";

/**
 * Google Gemini over REST, used when GEMINI_API_KEY is set (free tier works).
 * It gets the same self-contained prompts as manual mode (instructions + JSON Schema),
 * and its answer goes through the same zod validation, so honesty rules are identical.
 */
const MODELS = [process.env.GEMINI_MODEL, "gemini-3.5-flash", "gemini-flash-latest", "gemini-2.5-flash"].filter(Boolean) as string[];

async function generate(model: string, prompt: string): Promise<{ status: number; text?: string; message?: string }> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2 } }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) return { status: res.status, message: body?.error?.message ?? res.statusText };
  const text = (body?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
  return { status: 200, text };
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

export async function geminiJson<T>(prompt: string, schema: ZodType<T>): Promise<T> {
  let lastError = "";
  for (const model of MODELS) {
    let r = await generate(model, prompt);
    if (r.status === 404 || (r.status === 400 && /model/i.test(r.message ?? ""))) {
      lastError = r.message ?? "model not available";
      continue; // try the next model name
    }
    if (r.status === 429) throw new Error("The free AI quota is used up for now. Try again in a minute, or tomorrow if the daily limit was reached.");
    if (r.status !== 200) throw new Error(r.message ?? `AI request failed (${r.status})`);

    let v = validate(r.text ?? "", schema);
    if (!v.ok) {
      // One retry, telling the model exactly what was wrong.
      r = await generate(model, `${prompt}\n\nYour previous answer was invalid (${v.why}). Return the full JSON object again, matching the schema exactly.`);
      if (r.status !== 200) throw new Error(r.message ?? `AI request failed (${r.status})`);
      v = validate(r.text ?? "", schema);
      if (!v.ok) throw new Error(`The AI answer didn't match the expected format: ${v.why}`);
    }
    return v.value;
  }
  throw new Error(`No Gemini model was available: ${lastError}`);
}
