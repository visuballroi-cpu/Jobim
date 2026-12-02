import type { ZodType } from "zod/v4";
import { extractJson } from "./mode";

/**
 * Google Gemini over REST, used when GEMINI_API_KEY is set (free tier works).
 * It gets the same self-contained prompts as manual mode (instructions + JSON Schema),
 * and its answer goes through the same zod validation, so honesty rules are identical.
 */
const MODELS = [
  ...new Set(
    [process.env.GEMINI_MODEL, "gemini-3.5-flash", "gemini-flash-latest", "gemini-2.5-flash", "gemini-flash-lite-latest", "gemini-2.5-flash-lite"].filter(
      Boolean,
    ) as string[],
  ),
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Busy or out of quota for this model: worth trying another one. */
const isBusy = (status: number, message = "") => status === 429 || status >= 500 || /high demand|overloaded|unavailable|quota|exhausted/i.test(message);
const isMissing = (status: number, message = "") => status === 404 || (status === 400 && /model/i.test(message));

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
  let allBusy = true;
  for (const model of MODELS) {
    let r = await generate(model, prompt);
    if (r.status !== 200 && isBusy(r.status, r.message)) {
      await sleep(1500); // short spikes often clear in a second or two
      r = await generate(model, prompt);
    }
    if (r.status !== 200) {
      lastError = r.message ?? `status ${r.status}`;
      if (isMissing(r.status, r.message)) {
        allBusy = false;
        continue;
      }
      if (isBusy(r.status, r.message)) continue; // try the next model
      throw new Error(lastError);
    }

    let v = validate(r.text ?? "", schema);
    if (!v.ok) {
      // One retry, telling the model exactly what was wrong.
      const again = await generate(model, `${prompt}\n\nYour previous answer was invalid (${v.why}). Return the full JSON object again, matching the schema exactly.`);
      if (again.status !== 200) {
        lastError = again.message ?? `status ${again.status}`;
        continue;
      }
      v = validate(again.text ?? "", schema);
      if (!v.ok) {
        lastError = `The AI answer didn't match the expected format: ${v.why}`;
        continue;
      }
    }
    return v.value;
  }
  throw new Error(
    allBusy
      ? "The free AI service is busy right now. Wait a minute and try again."
      : `The AI service didn't respond properly: ${lastError}`,
  );
}
