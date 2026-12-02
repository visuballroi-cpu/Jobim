"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { aiMode } from "@/lib/ai/mode";
import { docToText, toDoc } from "@/lib/resume/doc";
import { buildReviewPrompt, buildRewritePrompt, readPasted, reviewResume, rewriteLines, type RewriteRequest } from "@/lib/resume/parse";
import { CritiqueSchema, RewriteSchema, type Critique, type Rewrite } from "@/lib/resume/schema";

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

const norm = (s: string) => s.replace(/^[•\-\s]+/, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Item ids are "b<index>" for bullet rewrites and "i<index>" for review issues. */
function withoutItem(q: Critique, id: string): Critique {
  const n = Number(id.slice(1));
  if (id[0] === "b") return { ...q, bullets: (q.bullets ?? []).filter((_, i) => i !== n) };
  return { ...q, issues: q.issues.filter((_, i) => i !== n) };
}

/** Replace `original` wherever it appears: the summary, a role description or a bullet. */
function replaceText(doc: ReturnType<typeof toDoc>, original: string, text: string): boolean {
  const o = norm(original);
  if (!o) return false;
  if (norm(doc.summary) === o) {
    doc.summary = text;
    return true;
  }
  for (const w of doc.work) {
    if (norm(w.description) === o) {
      w.description = text;
      return true;
    }
    const i = w.bullets.findIndex((b) => norm(b) === o);
    if (i !== -1) {
      w.bullets[i] = text;
      return true;
    }
  }
  return false;
}

export type ApplyState = { error?: string };

/** Put the user-approved text into the resume and drop the suggestion. */
export async function applyEdit(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  const id = String(formData.get("id") ?? "");
  const original = String(formData.get("original") ?? "");
  const text = String(formData.get("text") ?? "").trim();
  if (!text) return { error: "The new text is empty." };
  if (/\[[^\]]+\]/.test(text)) return { error: "Fill in or delete the [placeholders] first." };
  const { supabase, master } = await loadMaster();
  if (!master) return { error: "Add your resume first." };
  const doc = toDoc(master.data);
  if (!replaceText(doc, original, text)) {
    return { error: "Couldn't find this line in your resume any more. Change it in Edit content instead." };
  }
  const quality = master.quality as Critique | null;
  await supabase.from("resumes").update({ data: doc, quality: quality ? withoutItem(quality, id) : quality }).eq("id", master.id);
  revalidatePath("/resume");
  return {};
}

export async function dismissItem(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const { supabase, master } = await loadMaster();
  const quality = master?.quality as Critique | null;
  if (!master || !quality) return;
  await supabase.from("resumes").update({ quality: withoutItem(quality, id) }).eq("id", master.id);
  revalidatePath("/resume");
}

/* ---------- Rewrite with the user's own notes ---------- */

function mergeRewrites(q: Critique, r: Rewrite): Critique {
  const next: Critique = { ...q, issues: [...q.issues], bullets: [...(q.bullets ?? [])] };
  for (const it of r.items) {
    const n = Number(it.id.slice(1));
    const needsInput = /\[[^\]]+\]/.test(it.rewrite);
    if (it.id[0] === "b" && next.bullets[n]) {
      next.bullets[n] = { ...next.bullets[n], improved: it.rewrite, why: it.why, needsInput };
    } else if (it.id[0] === "i" && next.issues[n]) {
      next.issues[n] = { ...next.issues[n], rewrite: it.rewrite, original: next.issues[n].original || it.original };
    }
  }
  return next;
}

export type NotesState = { error?: string; done?: boolean; manual?: { prompt: string } };

export async function rewriteWithNotes(notes: { id: string; note: string; current: string }[]): Promise<NotesState> {
  const { supabase, master } = await loadMaster();
  const quality = master?.quality as Critique | null;
  if (!master || !quality) return { error: "Get a review first." };
  const items: RewriteRequest[] = notes
    .filter((x) => x.note.trim())
    .map((x) => {
      const n = Number(x.id.slice(1));
      if (x.id[0] === "b") {
        const b = quality.bullets?.[n];
        return { id: x.id, original: b?.original ?? "", issue: b?.why ?? "", suggestion: x.current, note: x.note.trim() };
      }
      const i = quality.issues[n];
      return { id: x.id, original: i?.original ?? "", issue: i ? `${i.area}: ${i.problem}` : "", suggestion: x.current || (i?.suggestion ?? ""), note: x.note.trim() };
    });
  if (!items.length) return { error: "Write a note on at least one line." };
  const text = docToText(toDoc(master.data));
  if (aiMode() === "manual") return { manual: { prompt: buildRewritePrompt(text, items) } };
  try {
    const r = await rewriteLines(text, items);
    await supabase.from("resumes").update({ quality: mergeRewrites(quality, r) }).eq("id", master.id);
  } catch (e) {
    return { error: `Rewrite failed: ${(e as Error).message}` };
  }
  revalidatePath("/resume");
  return { done: true };
}

export async function importRewrites(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const { supabase, master } = await loadMaster();
  const quality = master?.quality as Critique | null;
  if (!master || !quality) return { error: "Get a review first." };
  let r: Rewrite;
  try {
    r = readPasted(String(formData.get("answer") ?? ""), RewriteSchema);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await supabase.from("resumes").update({ quality: mergeRewrites(quality, r) }).eq("id", master.id);
  redirect("/resume");
}
