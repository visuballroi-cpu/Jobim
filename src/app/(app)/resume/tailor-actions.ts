"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { loadResume } from "@/lib/resume/store";
import { docToText } from "@/lib/resume/doc";
import { reviewResume } from "@/lib/resume/parse";
import { tailorResume } from "@/lib/resume/tailor";
import { aiModeFor } from "@/lib/ai/mode";
import type { Critique } from "@/lib/resume/schema";

export type TailorState = { error?: string };

/** Make a copy of a resume aimed at one role (or one job ad), with its own score and a list of what's missing. */
export async function tailorAction(_prev: TailorState, formData: FormData): Promise<TailorState> {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  if (!user) redirect("/login");
  const role = String(formData.get("role") ?? "").trim().slice(0, 120);
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const jobAd = String(formData.get("jobAd") ?? "").trim().slice(0, 8000);
  if (!role) return { error: "Write the role you want to aim this resume at." };

  const { current } = await loadResume(supabase, String(formData.get("from") ?? "") || null);
  if (!current) return { error: "Add your resume first." };
  const { data: facts } = await supabase.from("facts").select("label").eq("verified", true);

  let id: string;
  try {
    const t0 = Date.now();
    const result = await tailorResume(current.doc, role, (facts ?? []).map((f) => f.label), jobAd || undefined);
    result.doc.meta = { name: name || `${role} version`, targetRole: role, primary: false };

    let quality: Critique | null = null;
    if (aiModeFor("review") !== "manual") {
      try {
        quality = await reviewResume(docToText(result.doc), role);
      } catch {
        quality = { score: 0, strengths: [], issues: [], bullets: [] };
      }
    }
    if (quality) quality.gaps = result.gaps;
    console.info(`[tailor] "${role}" in ${Date.now() - t0}ms, ${result.gaps.length} gaps, ${result.reverted} lines kept original`);

    const { data, error } = await supabase
      .from("resumes")
      .insert({ user_id: user.id, kind: "master", language: "en", data: result.doc, quality, template: result.doc.design.template })
      .select("id")
      .single();
    if (error || !data) return { error: error?.message ?? "Couldn't save the tailored resume." };
    id = data.id;
  } catch (e) {
    console.error(`[tailor] failed: ${(e as Error).message}`);
    return { error: (e as Error).message };
  }
  revalidatePath("/resume");
  redirect(`/resume?id=${id}`);
}
