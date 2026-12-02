"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { findCity } from "@/lib/geo/cities";

export type PrefsState = { saved?: boolean };

export async function savePreferences(_prev: PrefsState, formData: FormData): Promise<PrefsState> {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  if (!user) return {};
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
  revalidatePath("/account");
  return { saved: true };
}
