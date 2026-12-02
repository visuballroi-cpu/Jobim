import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Wand2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { pickId } from "@/lib/resume/store";
import { CompanyAvatar } from "@/components/ui";
import { statusLabel } from "../statuses";
import { PrepCard, SalaryCard } from "../insights";

// Per-user page: always rendered on request.
export const instant = false;

const APPLIED_OR_LATER = ["applied", "screening", "technical_interview", "home_assignment", "final_interview", "offer", "hired"];
const INTERVIEWING = ["screening", "technical_interview", "home_assignment", "final_interview"];

export default async function ApplicationPage({ params }: PageProps<"/saved/[id]">) {
  const { id } = await params;
  if (!pickId(id)) notFound();
  const supabase = await createClient();
  const { data: app } = await supabase
    .from("applications")
    .select("id, status, job_id, jobs(title, company_name, location, url)")
    .eq("id", id)
    .maybeSingle();
  if (!app) notFound();
  const job = app.jobs as unknown as { title: string; company_name: string; location: string | null; url: string | null } | null;
  const interviewing = INTERVIEWING.includes(app.status);

  return (
    <div className="space-y-6">
      <Link href="/saved" className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft size={14} aria-hidden /> Back to saved jobs
      </Link>

      <header className="card flex flex-wrap items-start gap-4">
        <CompanyAvatar name={job?.company_name ?? "?"} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold" dir="auto">
            {job?.title}
          </h1>
          <p className="mt-1 text-ink-soft" dir="auto">
            {job?.company_name}
            {job?.location ? `, ${job.location}` : ""}
          </p>
          <p className="mt-2">
            <span className="rounded-full bg-brand-soft px-3 py-0.5 text-sm font-semibold text-brand">{statusLabel(app.status)}</span>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/jobs/${app.job_id}`} className="btn-quiet">
              Match details
            </Link>
            <Link href={`/resume/tailor?job=${app.job_id}`} className="btn-quiet">
              <Wand2 size={16} aria-hidden /> Tailor my resume
            </Link>
            {job?.url && (
              <a href={job.url} target="_blank" rel="noreferrer" className="btn-quiet">
                View posting <ExternalLink size={14} aria-hidden />
              </a>
            )}
          </div>
        </div>
      </header>

      {interviewing ? (
        <>
          <PrepCard appId={app.id} auto />
          <SalaryCard appId={app.id} auto />
        </>
      ) : (
        <>
          <SalaryCard appId={app.id} auto={APPLIED_OR_LATER.includes(app.status)} />
          <PrepCard appId={app.id} auto={false} />
        </>
      )}
    </div>
  );
}
