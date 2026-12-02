"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { aiMode } from "@/lib/ai/mode";
import { docToText, toDoc } from "@/lib/resume/doc";
import { buildReviewPrompt, readPasted, reviewResume } from "@/lib/resume/parse";
import { CritiqueSchema, type Critique } from "@/lib/resume/schema";

async function loadMaster() {
  const supabase = await createClient();
  const { data: master } = await supabase.from("resumes").select("id, data, quality").eq("kind", "master").order("created_at", { ascending: false }).limit(1).maybeSingle();
  return { supabase, master };
}

export type ReviewState = { error?: string; manual?: { prompt: string } };

/** Fresh review of the current resume. API mode runs it directly; manual mode returns a prompt. */
export async function requestReview(): Promise<ReviewState> {
  const { supabase, master } = await loadMaster();
  if (!master) return { error: "Add your resume first." };
  const text = docToText(toDoc(master.data));
  if (aiMode() === "manual") return { manual: { prompt: buildReviewPrompt(text) } };
  try {
    const critique = await reviewResume(text);
    await supabase.from("resumes").update({ quality: critique }).eq("id", master.id);
  } catch (e) {
    return { error: `Review failed: ${(e as Error).message}` };
  }
  redirect("/resume");
}

export async function importReview(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const { supabase, master } = await loadMaster();
  if (!master) return { error: "Add your resume first." };
  let critique: Critique;
  try {
    critique = readPasted(String(formData.get("answer") ?? ""), CritiqueSchema);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await supabase.from("resumes").update({ quality: critique }).eq("id", master.id);
  redirect("/resume");
}

const norm = (s: string) => s.replace(/^[•\-•\s]+/, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Replace one bullet with the user-approved rewrite, and drop that suggestion from the list. */
export async function applyBullet(formData: FormData): Promise<void> {
  const original = String(formData.get("original") ?? "");
  const improved = String(formData.get("improved") ?? "").trim();
  if (!improved || /\[[^\]]+\]/.test(improved)) return; // placeholders must be filled in first
  const { supabase, master } = await loadMaster();
  if (!master) return;

  const doc = toDoc(master.data);
  let replaced = false;
  for (const w of doc.work) {
    const i = w.bullets.findIndex((b) => norm(b) === norm(original));
    if (i !== -1) {
      w.bullets[i] = improved;
      replaced = true;
      break;
    }
  }
  const quality = master.quality as Critique | null;
  const nextQuality = quality ? { ...quality, bullets: (quality.bullets ?? []).filter((b) => norm(b.original) !== norm(original)) } : quality;
  await supabase.from("resumes").update({ data: replaced ? doc : master.data, quality: nextQuality }).eq("id", master.id);
  revalidatePath("/resume");
}

export async function dismissBullet(formData: FormData): Promise<void> {
  const original = String(formData.get("original") ?? "");
  const { supabase, master } = await loadMaster();
  const quality = master?.quality as Critique | null;
  if (!master || !quality) return;
  await supabase
    .from("resumes")
    .update({ quality: { ...quality, bullets: (quality.bullets ?? []).filter((b) => norm(b.original) !== norm(original)) } })
    .eq("id", master.id);
  revalidatePath("/resume");
}
