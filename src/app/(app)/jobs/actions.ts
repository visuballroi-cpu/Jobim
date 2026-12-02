"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { createAdminClient } from "@/lib/supabase/admin";
import { appOrigin, startScan } from "@/lib/jobs/scan";
import { dedupeHash, detectLanguage, detectWorkMode, locate } from "@/lib/jobs/normalize";

async function requireUser() {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  if (!user) redirect("/login");
  return { supabase, user };
}

export type ScanState = { message?: string; error?: string };

export async function scanNow(_prev: ScanState): Promise<ScanState> {
  const { supabase } = await requireUser();
  const { data: profile } = await supabase.from("profiles").select("target_roles").maybeSingle();
  const roles: string[] = profile?.target_roles ?? [];
  if (!roles.length) return { error: "Add your target roles in My account first. Jobim searches for those." };

  // Cost guard: at most one manual scan per hour.
  const { data: last } = await supabase.from("scan_runs").select("started_at").order("started_at", { ascending: false }).limit(1).maybeSingle();
  if (last && Date.now() - new Date(last.started_at).getTime() < 60 * 60 * 1000) {
    return { error: "A scan ran in the last hour. New jobs from it appear here within a few minutes." };
  }
  try {
    const result = await startScan(roles, appOrigin());
    console.info(`[scan] manual: ${result.started} source(s) started`, JSON.stringify(result.results ?? result.reason));
    if (!result.started) return { error: result.reason ?? "The scan couldn't start. Try again in a few minutes." };
    return { message: "Scan started. New jobs appear here in 2–5 minutes. Refresh the page to see them." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/** Search the job boards for one title right now, without changing the saved target roles. */
export async function searchBoards(_prev: ScanState, formData: FormData): Promise<ScanState> {
  await requireUser();
  const q = String(formData.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return { error: "Type a job title to search for." };
  // Cost guard: the same title at most once every 30 minutes, across everyone.
  const admin = createAdminClient();
  const { data: recent } = await admin
    .from("scan_runs")
    .select("started_at")
    .contains("queries", [q])
    .gte("started_at", new Date(Date.now() - 30 * 60 * 1000).toISOString())
    .limit(1);
  if (recent?.length) return { message: `"${q}" was searched a few minutes ago. Results appear here as they arrive; refresh in a minute.` };
  try {
    const result = await startScan([q], appOrigin());
    console.info(`[scan] search "${q}": ${result.started} source(s) started`);
    if (!result.started) return { error: result.reason ?? "The search couldn't start. Try again in a few minutes." };
    return { message: `Searching LinkedIn, Drushim, AllJobs and JobMaster for "${q}". New jobs appear here in 2–5 minutes; refresh to see them.` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function saveJob(formData: FormData) {
  const { supabase, user } = await requireUser();
  const jobId = String(formData.get("jobId"));
  const { data: app } = await supabase
    .from("applications")
    .upsert({ user_id: user.id, job_id: jobId, status: "saved" }, { onConflict: "user_id,job_id", ignoreDuplicates: true })
    .select("id")
    .maybeSingle();
  if (app) await supabase.from("status_events").insert({ user_id: user.id, application_id: app.id, to_status: "saved" });
  revalidatePath("/jobs");
}

export type AddJobState = { error?: string };

/** Paste a job you found yourself (a friend's referral, a WhatsApp group…). */
export async function addJob(_prev: AddJobState, formData: FormData): Promise<AddJobState> {
  const { supabase, user } = await requireUser();
  const title = String(formData.get("title") ?? "").trim();
  const company = String(formData.get("company") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim() || null;
  const url = String(formData.get("url") ?? "").trim() || null;
  if (!title || !company || description.length < 50) {
    return { error: "Fill in the title, the company, and paste the full job description." };
  }
  const { lat, lng } = locate(location);
  const db = createAdminClient();
  const { data: job, error } = await db
    .from("jobs")
    .insert({
      source: "manual",
      external_id: randomUUID(),
      url,
      title,
      company_name: company,
      location,
      lat,
      lng,
      work_mode: detectWorkMode(title, description, location),
      language: detectLanguage(`${title} ${description}`),
      description,
      posted_at: new Date().toISOString(),
      dedupe_hash: dedupeHash(company, title),
      added_by: user.id,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await supabase.from("applications").insert({ user_id: user.id, job_id: job.id, status: "saved" });
  redirect("/jobs?sort=newest");
}
