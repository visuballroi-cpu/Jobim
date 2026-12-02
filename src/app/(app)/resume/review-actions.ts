"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadResume } from "@/lib/resume/store";
import { currentUser } from "@/lib/supabase/user";
import { aiModeFor } from "@/lib/ai/mode";
import { docToText, type ResumeDoc } from "@/lib/resume/doc";
import { buildReviewPrompt, buildRewritePrompt, readPasted, reviewResume, rewriteLines, type RewriteRequest } from "@/lib/resume/parse";
import { CritiqueSchema, RewriteSchema, type Critique, type Rewrite } from "@/lib/resume/schema";

async function loadMaster(id: string | null) {
  const supabase = await createClient();
  const { current } = await loadResume(supabase, id);
  return { supabase, master: current && { id: current.id, data: current.doc, quality: current.quality, targetRole: current.targetRole } };
}

const rid = (fd: FormData) => String(fd.get("resumeId") ?? "") || null;

export type ReviewState = { error?: string; manual?: { prompt: string } };

/** Fresh review of the current resume. API mode runs it directly; manual mode returns a prompt. */
export async function requestReview(resumeId: string): Promise<ReviewState> {
  const { supabase, master } = await loadMaster(resumeId);
  if (!master) return { error: "Add your resume first." };
  const text = docToText(master.data);
  if (aiModeFor("review") === "manual") return { manual: { prompt: buildReviewPrompt(text, master.targetRole) } };
  try {
    const critique = await reviewResume(text, master.targetRole);
    await supabase.from("resumes").update({ quality: critique }).eq("id", master.id);
  } catch (e) {
    return { error: `Review failed: ${(e as Error).message}` };
  }
  redirect(`/resume?id=${master.id}`);
}

export async function importReview(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const { supabase, master } = await loadMaster(rid(formData));
  if (!master) return { error: "Add your resume first." };
  let critique: Critique;
  try {
    critique = readPasted(String(formData.get("answer") ?? ""), CritiqueSchema);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await supabase.from("resumes").update({ quality: critique }).eq("id", master.id);
  redirect(`/resume?id=${master.id}`);
}

const norm = (s?: string | null) => (s ?? "").replace(/^[•\-\s]+/, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Item ids are "b<index>" for bullet rewrites and "i<index>" for review issues. */
function withoutItem(q: Critique, id: string): Critique {
  const n = Number(id.slice(1));
  if (id[0] === "b") return { ...q, bullets: (q.bullets ?? []).filter((_, i) => i !== n) };
  return { ...q, issues: q.issues.filter((_, i) => i !== n) };
}

/** Replace `original` wherever it appears: the summary, a role description or a bullet. */
function replaceText(doc: ResumeDoc, original: string, text: string): boolean {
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
  const { supabase, master } = await loadMaster(rid(formData));
  if (!master) return { error: "Add your resume first." };
  const doc = structuredClone(master.data);
  if (!replaceText(doc, original, text)) {
    return { error: "Couldn't find this line in your resume any more. Change it in Edit content instead." };
  }
  const quality = master.quality as Critique | null;
  await supabase.from("resumes").update({ data: doc, quality: quality ? withoutItem(quality, id) : quality }).eq("id", master.id);
  revalidatePath("/resume");
  return {};
}

/** Save every ready suggestion at once. Ones with [placeholders] or no matching line are left for later. */
export async function applyMany(resumeId: string, edits: { id: string; original: string; text: string }[]): Promise<{ applied: number; skipped: number; error?: string }> {
  const { supabase, master } = await loadMaster(resumeId);
  if (!master) return { applied: 0, skipped: edits.length, error: "Add your resume first." };
  const doc = structuredClone(master.data);
  const done = new Set<string>();
  for (const e of edits) {
    const text = e.text.trim();
    if (!text || /\[[^\]]+\]/.test(text)) continue;
    if (replaceText(doc, e.original, text)) done.add(e.id);
  }
  const q = master.quality;
  const quality = q && {
    ...q,
    issues: q.issues.filter((_, i) => !done.has(`i${i}`)),
    bullets: (q.bullets ?? []).filter((_, i) => !done.has(`b${i}`)),
  };
  if (done.size) await supabase.from("resumes").update({ data: doc, quality }).eq("id", master.id);
  revalidatePath("/resume");
  return { applied: done.size, skipped: edits.length - done.size };
}

/**
 * Save the ready suggestions into a new copy and keep the original untouched.
 * The copy gets its own review right away, so it has its own score.
 */
export async function saveAsNew(
  resumeId: string,
  name: string,
  edits: { id: string; original: string; text: string }[],
): Promise<{ error?: string }> {
  const { supabase, master } = await loadMaster(resumeId);
  const user = await currentUser(supabase);
  if (!master || !user) return { error: "Add your resume first." };
  const doc = structuredClone(master.data);
  for (const e of edits) {
    const text = e.text.trim();
    if (text && !/\[[^\]]+\]/.test(text)) replaceText(doc, e.original, text);
  }
  doc.meta = { name: name.trim().slice(0, 80) || `${doc.meta.name || "My resume"} (edited)`, targetRole: master.targetRole, primary: false };

  let quality: Critique | null = null;
  if (aiModeFor("review") !== "manual") {
    try {
      quality = await reviewResume(docToText(doc), master.targetRole);
    } catch {
      quality = null; // the copy is still saved; the user can run a review from its page
    }
  }
  const { data, error } = await supabase
    .from("resumes")
    .insert({ user_id: user.id, kind: "master", language: "en", data: doc, quality, template: doc.design.template })
    .select("id")
    .single();
  if (error || !data) return { error: error?.message ?? "Couldn't save the copy." };
  revalidatePath("/resume");
  redirect(`/resume?id=${data.id}`);
}

export async function dismissItem(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const { supabase, master } = await loadMaster(rid(formData));
  const quality = master?.quality as Critique | null;
  if (!master || !quality) return;
  await supabase.from("resumes").update({ quality: withoutItem(quality, id) }).eq("id", master.id);
  revalidatePath("/resume");
}

/* ---------- Rewrite with the user's own notes ---------- */

/** Every line Apply can replace: the summary, role descriptions and bullets. */
function resumeLines(doc: ResumeDoc): string[] {
  return [doc.summary, ...doc.work.flatMap((w) => [w.description, ...w.bullets])].filter((l) => l.trim());
}

const words = (s: string) => new Set(norm(s).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2));

/** The resume line this text is about: exact match first, otherwise the line sharing the most words. */
function matchLine(doc: ResumeDoc, ...hints: string[]): string {
  const lines = resumeLines(doc);
  for (const h of hints) {
    const exact = lines.find((l) => norm(l) === norm(h));
    if (h && exact) return exact;
  }
  let best = "";
  let bestScore = 0;
  for (const h of hints.filter(Boolean)) {
    const hw = words(h);
    for (const l of lines) {
      const lw = words(l);
      const shared = [...hw].filter((w) => lw.has(w)).length;
      const score = shared / Math.max(1, Math.min(hw.size, lw.size));
      if (score > bestScore) [best, bestScore] = [l, score];
    }
  }
  return bestScore >= 0.5 ? best : "";
}

function mergeRewrites(q: Critique, r: Rewrite, doc: ResumeDoc): Critique {
  const next: Critique = { ...q, issues: [...q.issues], bullets: [...(q.bullets ?? [])] };
  for (const it of r.items) {
    const n = Number(it.id.slice(1));
    const needsInput = /\[[^\]]+\]/.test(it.rewrite);
    if (it.id[0] === "b" && next.bullets[n]) {
      next.bullets[n] = { ...next.bullets[n], improved: it.rewrite, why: it.why, needsInput };
    } else if (it.id[0] === "i" && next.issues[n]) {
      const issue = next.issues[n];
      // Find the real line, so Apply can replace it even when the model paraphrased "original".
      const original = matchLine(doc, issue.original ?? "", it.original ?? "", it.rewrite ?? "") || (issue.original ?? "");
      next.issues[n] = { ...issue, rewrite: it.rewrite, original };
    }
  }
  return next;
}

export type NotesState = { error?: string; done?: boolean; manual?: { prompt: string } };

export async function rewriteWithNotes(resumeId: string, notes: { id: string; note: string; current: string }[]): Promise<NotesState> {
  const { supabase, master } = await loadMaster(resumeId);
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
  const text = docToText(master.data);
  if (aiModeFor("rewrite") === "manual") return { manual: { prompt: buildRewritePrompt(text, items, master.targetRole) } };
  try {
    const t0 = Date.now();
    const r = await rewriteLines(text, items, master.targetRole);
    const merged = mergeRewrites(quality, r, master.data);
    console.info(`[rewrite] ${items.length} asked, ${r.items.length} returned in ${Date.now() - t0}ms; ids ${r.items.map((i) => i.id).join(",")}`);
    await supabase.from("resumes").update({ quality: merged }).eq("id", master.id);
  } catch (e) {
    console.error(`[rewrite] failed: ${(e as Error).message}`);
    return { error: `Rewrite failed: ${(e as Error).message}` };
  }
  revalidatePath("/resume");
  return { done: true };
}

export async function importRewrites(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const { supabase, master } = await loadMaster(rid(formData));
  const quality = master?.quality as Critique | null;
  if (!master || !quality) return { error: "Get a review first." };
  let r: Rewrite;
  try {
    r = readPasted(String(formData.get("answer") ?? ""), RewriteSchema);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await supabase.from("resumes").update({ quality: mergeRewrites(quality, r, master.data) }).eq("id", master.id);
  redirect(`/resume?id=${master.id}`);
}
