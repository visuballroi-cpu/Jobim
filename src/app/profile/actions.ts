"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { findCity } from "@/lib/geo/cities";

const LEVELS = new Set(["familiar", "working", "expert"]);
const KINDS = new Set(["skill", "tool", "experience", "education", "certification", "language", "achievement", "project"]);

/** Saves the user's review of extracted facts. Only the user can verify, change a level, or delete. */
export async function saveFacts(formData: FormData) {
  const supabase = await createClient();
  const ids = formData.getAll("id").map(String);
  for (const id of ids) {
    if (formData.get(`delete:${id}`)) {
      await supabase.from("facts").delete().eq("id", id);
      continue;
    }
    const level = String(formData.get(`level:${id}`) ?? "");
    await supabase
      .from("facts")
      .update({ verified: formData.get(`verified:${id}`) === "on", level: LEVELS.has(level) ? level : null })
      .eq("id", id);
  }
  revalidatePath("/profile");
}

/** A fact the user adds by hand is verified by definition — it comes from them, not the AI. */
export async function addFact(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const label = String(formData.get("label") ?? "").trim();
  const kind = String(formData.get("kind") ?? "skill");
  const level = String(formData.get("level") ?? "");
  if (!user || !label || !KINDS.has(kind)) return;
  await supabase.from("facts").insert({
    user_id: user.id,
    kind,
    label,
    level: LEVELS.has(level) ? level : null,
    source: "user",
    verified: true,
  });
  revalidatePath("/profile");
}

export async function savePreferences(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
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
  await supabase.from("profiles").upsert(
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
  revalidatePath("/profile");
}
