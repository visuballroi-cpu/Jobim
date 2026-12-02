"use server";

import { createClient } from "@/lib/supabase/server";
import { loadMatchContext } from "@/lib/jobs/feed";
import { analyzeJobFit, type JobFit } from "@/lib/match/analyze";

export type FitState = { error?: string; fit?: JobFit };

export async function analyzeFit(jobId: string, resumeId: string | null): Promise<FitState> {
  const supabase = await createClient();
  const [{ data: job }, ctx] = await Promise.all([
    supabase.from("jobs").select("title, company_name, description").eq("id", jobId).maybeSingle(),
    loadMatchContext(supabase, resumeId),
  ]);
  if (!job) return { error: "This job is no longer available." };
  if (!ctx.matchProfile.resumeText) return { error: "Add your resume first." };
  try {
    const t0 = Date.now();
    const fit = await analyzeJobFit({ title: job.title, company: job.company_name, description: job.description }, ctx.matchProfile.resumeText, ctx.confirmedFacts);
    console.info(`[fit] ${fit.requirements.length} requirements in ${Date.now() - t0}ms`);
    return { fit };
  } catch (e) {
    console.error(`[fit] failed: ${(e as Error).message}`);
    return { error: (e as Error).message };
  }
}
