"use server";

import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { loadResume } from "@/lib/resume/store";
import { docToText } from "@/lib/resume/doc";
import { estimateSalary, prepareInterview, type JobInfo, type Prep, type Salary } from "@/lib/career/insights";
import { statusLabel } from "./statuses";

export type InsightKind = "salary" | "interview";
export type InsightState = { error?: string; salary?: Salary; prep?: Prep; createdAt?: string };

/**
 * Salary range and interview prep for one saved job, kept per application
 * (in interview_preps, by round_type) so they're generated once and reopen instantly.
 */
export async function getInsight(appId: string, kind: InsightKind, regenerate = false): Promise<InsightState> {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  if (!user) return { error: "Your session expired. Log in again." };

  if (!regenerate) {
    const { data: cached } = await supabase
      .from("interview_preps")
      .select("content, created_at")
      .eq("application_id", appId)
      .eq("round_type", kind)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (cached) return kind === "salary" ? { salary: cached.content as Salary, createdAt: cached.created_at } : { prep: cached.content as Prep, createdAt: cached.created_at };
  }

  const { data: app } = await supabase
    .from("applications")
    .select("status, resume_id, jobs(title, company_name, location, description, salary_min, salary_max)")
    .eq("id", appId)
    .maybeSingle();
  const j = (app?.jobs ?? null) as unknown as { title: string; company_name: string; location: string | null; description: string; salary_min: number | null; salary_max: number | null } | null;
  if (!app || !j) return { error: "This job is no longer saved." };
  const job: JobInfo = { title: j.title, company: j.company_name, location: j.location, description: j.description, salaryMin: j.salary_min, salaryMax: j.salary_max };

  try {
    const t0 = Date.now();
    let content: Salary | Prep;
    if (kind === "salary") content = await estimateSalary(job);
    else {
      const { current } = await loadResume(supabase, app.resume_id);
      if (!current) return { error: "Add your resume first, so the prep uses your real experience." };
      content = await prepareInterview(job, docToText(current.doc), statusLabel(app.status));
    }
    console.info(`[insight] ${kind} in ${Date.now() - t0}ms`);
    const { data: row } = await supabase
      .from("interview_preps")
      .insert({ user_id: user.id, application_id: appId, round_type: kind, content })
      .select("created_at")
      .single();
    return kind === "salary" ? { salary: content as Salary, createdAt: row?.created_at } : { prep: content as Prep, createdAt: row?.created_at };
  } catch (e) {
    console.error(`[insight] ${kind} failed: ${(e as Error).message}`);
    return { error: (e as Error).message };
  }
}
