import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listResumes, pickId } from "@/lib/resume/store";
import { TailorForm } from "./tailor-form";

// Per-user page: always rendered on request.
export const instant = false;

export default async function TailorPage({ searchParams }: PageProps<"/resume/tailor">) {
  const sp = await searchParams;
  const supabase = await createClient();
  const jobId = pickId(sp.job);
  const [all, { data: profile }, { data: job }] = await Promise.all([
    listResumes(supabase),
    supabase.from("profiles").select("target_roles").maybeSingle(),
    jobId ? supabase.from("jobs").select("title, company_name, description").eq("id", jobId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (!all.length) redirect("/resume");
  const from = pickId(sp.from);
  const base = (from && all.find((r) => r.id === from)) || all[0];

  return (
    <div className="max-w-2xl card space-y-5">
      <Link href={`/resume?id=${base.id}`} className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
        Back to My resume
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{job ? "Tailor your resume to this job" : "Tailor your resume to a role"}</h1>
        <p className="mt-1 text-ink-soft">
          Jobim makes a copy that leads with your most relevant experience and uses the role&apos;s language where it truly fits.
          It never adds a skill or experience you don&apos;t have. What&apos;s missing for the role is listed separately, with what
          to do about it. Your original stays as it is.
        </p>
      </div>
      {job && (
        <div className="rounded-xl bg-wash p-4">
          <p className="font-semibold" dir="auto">
            {job.title}
          </p>
          <p className="text-sm text-ink-soft" dir="auto">
            {job.company_name}
          </p>
        </div>
      )}
      <TailorForm
        resumes={all.map((r) => ({ id: r.id, name: r.name }))}
        baseId={base.id}
        role={job?.title ?? ""}
        name={job ? `${job.company_name} – ${job.title}`.slice(0, 80) : ""}
        jobAd={job?.description ?? ""}
        fromJob={Boolean(job)}
        roleSuggestions={profile?.target_roles ?? []}
      />
    </div>
  );
}
