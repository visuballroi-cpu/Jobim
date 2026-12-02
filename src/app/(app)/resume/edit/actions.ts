"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { ResumeDocSchema, roleYears, toDoc, type ResumeDoc } from "@/lib/resume/doc";

export type SaveState = { ok?: boolean; error?: string; savedAt?: number };

/**
 * Saves the builder content as the master resume, and adds what the user typed to their facts.
 * Anything the user writes themselves counts as confirmed — it comes from them, not from AI.
 */
export async function saveResumeDoc(json: string): Promise<SaveState> {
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

  const { data: master } = await supabase.from("resumes").select("id, version").eq("kind", "master").order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { error } = master
    ? await supabase.from("resumes").update({ data: doc, template: doc.design.template, version: (master.version ?? 1) + 1 }).eq("id", master.id)
    : await supabase.from("resumes").insert({ user_id: user.id, kind: "master", language: "en", data: doc, template: doc.design.template });
  if (error) return { error: error.message };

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
  return { ok: true, savedAt: Date.now() };
}

/** Remember the chosen design. */
export async function saveDesign(template: string, color: string): Promise<SaveState> {
  const supabase = await createClient();
  const { data: master } = await supabase.from("resumes").select("id, data").eq("kind", "master").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!master) return { error: "Save your resume first." };
  const data = { ...toDoc(master.data), design: { template, color } };
  const { error } = await supabase.from("resumes").update({ data, template }).eq("id", master.id);
  return error ? { error: error.message } : { ok: true };
}
