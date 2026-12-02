"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { findCity } from "@/lib/geo/cities";
import { loadResume } from "@/lib/resume/store";
import { docToText } from "@/lib/resume/doc";
import { suggestRoles } from "@/lib/resume/parse";

export type PrefsState = { saved?: boolean; error?: string };

export async function savePreferences(_prev: PrefsState, formData: FormData): Promise<PrefsState> {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  if (!user) return { error: "Your session expired. Log in again." };
  const list = (k: string) =>
    String(formData.get(k) ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  const num = (k: string) => {
    const v = Number(formData.get(k));
    return Number.isFinite(v) && v > 0 ? Math.round(v) : null;
  };
  const homeCity = String(formData.get("home_city") ?? "").trim();
  const city = findCity(homeCity);
  const { error } = await supabase.from("profiles").upsert(
    {
      user_id: user.id,
      home_lat: city?.lat ?? null,
      home_lng: city?.lng ?? null,
      target_roles: list("target_roles"),
      seniority: String(formData.get("seniority") ?? "") || null,
      home_city: homeCity || null,
      max_distance_km: num("max_distance_km"),
      work_modes: formData.getAll("work_modes").map(String),
      job_languages: formData.getAll("job_languages").map(String),
      salary_min: num("salary_min"),
      salary_max: num("salary_max"),
      excluded_companies: list("excluded_companies"),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) {
    console.error(`[prefs] save failed: ${error.message}`);
    return { error: `Couldn't save: ${error.message}` };
  }
  revalidatePath("/account");
  revalidatePath("/jobs");
  return { saved: true };
}

export type RolesState = { error?: string; roles?: { title: string; titleHe: string; why: string }[] };

/** Titles similar to what the user's resume shows, to search for as well. */
export async function suggestRolesAction(current: string[]): Promise<RolesState> {
  const supabase = await createClient();
  const { current: resume } = await loadResume(supabase);
  if (!resume) return { error: "Add your resume first, so suggestions are based on your real experience." };
  try {
    const r = await suggestRoles(docToText(resume.doc), current);
    const have = new Set(current.map((c) => c.toLowerCase()));
    return { roles: r.roles.filter((x) => !have.has(x.title.toLowerCase())) };
  } catch (e) {
    console.error(`[roles] failed: ${(e as Error).message}`);
    return { error: (e as Error).message };
  }
}
