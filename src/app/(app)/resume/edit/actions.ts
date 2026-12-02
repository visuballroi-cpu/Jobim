"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { ResumeDocSchema, roleYears, type ResumeDoc } from "@/lib/resume/doc";
import { loadResume } from "@/lib/resume/store";

export type SaveState = { ok?: boolean; error?: string; savedAt?: number; id?: string };

/**
 * Saves the builder content as the master resume, and adds what the user typed to their facts.
 * Anything the user writes themselves counts as confirmed — it comes from them, not from AI.
 */
export async function saveResumeDoc(json: string, id?: string | null): Promise<SaveState> {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  if (!user) return { error: "Your session expired. Log in again." };

  let doc: ResumeDoc;
  try {
    const parsed = ResumeDocSchema.safeParse(JSON.parse(json));
    if (!parsed.success) return { error: `Some fields are too long or invalid: ${parsed.error.issues[0]?.path.join(".")}` };
    doc = parsed.data;
  } catch {
    return { error: "Couldn't read the form. Reload the page and try again." };
  }
  // Drop empty rows so they don't print.
  doc.work = doc.work.filter((w) => w.company.trim() || w.position.trim());
  doc.work.forEach((w) => (w.bullets = w.bullets.map((b) => b.trim()).filter(Boolean)));
  doc.skills = [...new Set(doc.skills.map((s) => s.trim()).filter(Boolean))];
  doc.languages = doc.languages.filter((l) => l.name.trim());
  doc.education = doc.education.filter((e) => e.degree.trim() || e.institution.trim());
  doc.military = doc.military.filter((m) => m.role.trim() || m.unit.trim());
  doc.other = doc.other.filter((o) => o.title.trim());
  doc.basics.links = doc.basics.links.filter((l) => l.url.trim());

  const { current: master } = await loadResume(supabase, id);
  let savedId = master?.id;
  if (master) {
    doc.meta = master.doc.meta; // name, target role and main flag are set from My resume, not the builder
    const { error } = await supabase.from("resumes").update({ data: doc, template: doc.design.template }).eq("id", master.id);
    if (error) return { error: error.message };
  } else {
    doc.meta = { name: "My resume", targetRole: "", primary: true };
    const { data, error } = await supabase
      .from("resumes")
      .insert({ user_id: user.id, kind: "master", language: "en", data: doc, template: doc.design.template })
      .select("id")
      .single();
    if (error) return { error: error.message };
    savedId = data.id;
  }

  // Sync facts: add skills, languages and roles the user wrote that aren't in their facts yet.
  const { data: existing } = await supabase.from("facts").select("label");
  const known = new Set((existing ?? []).map((f) => f.label.toLowerCase()));
  const add: { user_id: string; kind: string; label: string; years: number | null; source: string; verified: boolean }[] = [];
  const push = (kind: string, label: string, years: number | null = null) => {
    if (label && !known.has(label.toLowerCase())) {
      known.add(label.toLowerCase());
      add.push({ user_id: user.id, kind, label, years, source: "user", verified: true });
    }
  };
  doc.skills.forEach((s) => push("skill", s));
  doc.languages.forEach((l) => push("language", l.name));
  doc.work.forEach((w) => push("experience", [w.position, w.company].filter(Boolean).join(" @ "), roleYears(w)));
  if (add.length) await supabase.from("facts").insert(add);

  await supabase.from("profiles").upsert({ user_id: user.id, full_name: doc.basics.name || null }, { onConflict: "user_id" });
  revalidatePath("/resume");
  return { ok: true, savedAt: Date.now(), id: savedId };
}

/** Remember the chosen design. */
export async function saveDesign(id: string, template: string, color: string): Promise<SaveState> {
  const supabase = await createClient();
  const { current: master } = await loadResume(supabase, id);
  if (!master) return { error: "Save your resume first." };
  const data = { ...master.doc, design: { template, color } };
  const { error } = await supabase.from("resumes").update({ data, template }).eq("id", master.id);
  return error ? { error: error.message } : { ok: true };
}

/** Keep this design as its own named version in My resume; the current one is unchanged. */
export async function saveDesignAs(id: string, name: string, template: string, color: string): Promise<SaveState> {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  const { current } = await loadResume(supabase, id);
  if (!user || !current) return { error: "Save your resume first." };
  const doc = { ...current.doc, design: { template, color }, meta: { ...current.doc.meta, name: name.trim().slice(0, 80) || `${current.name} (copy)`, primary: false } };
  const { data, error } = await supabase
    .from("resumes")
    .insert({ user_id: user.id, kind: "master", language: "en", data: doc, quality: current.quality, template })
    .select("id")
    .single();
  if (error || !data) return { error: error?.message ?? "Couldn't save the copy." };
  revalidatePath("/resume");
  return { ok: true, id: data.id };
}
