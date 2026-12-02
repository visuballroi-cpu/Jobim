import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, ExternalLink, MapPin, Wand2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { loadMatchContext, timeAgo, type FeedJob } from "@/lib/jobs/feed";
import { scoreJob } from "@/lib/match/score";
import { pickId } from "@/lib/resume/store";
import { CompanyAvatar, ScoreRing } from "@/components/ui";
import { SaveJobButton } from "@/components/save-job-button";
import { FitAnalysis } from "./fit-analysis";

// Per-user page: always rendered on request.
export const instant = false;

const PARTS = [
  { key: "skills", label: "Skills the ad names", weight: "55%" },
  { key: "title", label: "Title vs your target roles", weight: "25%" },
  { key: "experience", label: "Years of experience", weight: "10%" },
  { key: "conditions", label: "Location, work mode, language", weight: "10%" },
] as const;

const GROUPS = [
  { mark: "have", title: "Your resume shows", cls: "chip-have" },
  { mark: "unshown", title: "You have, this resume doesn't show", cls: "chip-unshown" },
  { mark: "close", title: "Close to what you have", cls: "chip-close" },
  { mark: "miss", title: "Missing", cls: "chip-miss" },
] as const;

export default async function JobPage({ params, searchParams }: PageProps<"/jobs/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!pickId(id)) notFound();
  const supabase = await createClient();
  const [{ data: job }, ctx, { data: app }] = await Promise.all([
    supabase.from("jobs").select("*").eq("id", id).maybeSingle(),
    loadMatchContext(supabase, pickId(sp.r)),
    supabase.from("applications").select("id").eq("job_id", id).maybeSingle(),
  ]);
  if (!job) notFound();
  const j = job as FeedJob;
  const match = scoreJob(j, ctx.matchProfile);
  const resumeId = ctx.resume?.id ?? null;
  const unshown = match.marks.filter((m) => m.mark === "unshown");

  return (
    <div className="space-y-6">
      <Link href={`/jobs${resumeId ? `?r=${resumeId}` : ""}`} className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft size={14} aria-hidden /> Back to jobs
      </Link>

      <header className="card flex flex-wrap items-start gap-4">
        <CompanyAvatar name={j.company_name} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold" dir="auto">
            {j.title}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-ink-soft">
            <span className="font-medium text-ink" dir="auto">
              {j.company_name}
            </span>
            {j.location && (
              <span className="inline-flex items-center gap-1" dir="auto">
                <MapPin size={14} aria-hidden />
                {j.work_mode === "remote" ? "Remote" : j.location}
                {match.distanceKm !== null && j.work_mode !== "remote" ? `, ${match.distanceKm} km` : ""}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock size={14} aria-hidden />
              {timeAgo(j.posted_at ?? j.created_at)}
            </span>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/resume/tailor?job=${j.id}${resumeId ? `&from=${resumeId}` : ""}`} className="btn">
              <Wand2 size={16} aria-hidden /> Tailor my resume to this job
            </Link>
            {j.url && (
              <a href={j.url} target="_blank" rel="noreferrer" className="btn-quiet">
                View posting <ExternalLink size={14} aria-hidden />
              </a>
            )}
            <SaveJobButton jobId={j.id} saved={Boolean(app)} />
          </div>
        </div>
      </header>

      <section className="card space-y-5" aria-labelledby="score">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <ScoreRing score={match.score} size={72} />
            <div>
              <h2 id="score" className="font-bold">
                Match now
              </h2>
              <p className="text-sm text-ink-soft">With {ctx.resume?.name ?? "your facts"}</p>
            </div>
          </div>
          {match.potential > match.score && (
            <div className="flex items-center gap-3">
              <ScoreRing score={match.potential} size={72} />
              <div>
                <h2 className="font-bold">Potential</h2>
                <p className="max-w-xs text-sm text-ink-soft">If this resume showed the {unshown.length} skill{unshown.length > 1 ? "s" : ""} you&apos;ve confirmed you have. Tailoring does that.</p>
              </div>
            </div>
          )}
        </div>
        {ctx.resumes.length > 1 && (
          <p className="flex flex-wrap gap-2 text-sm">
            <span className="text-ink-soft">Score with:</span>
            {ctx.resumes.map((r) => (
              <Link
                key={r.id}
                href={`/jobs/${j.id}?r=${r.id}`}
                className={`rounded-full px-3 py-0.5 ${r.id === resumeId ? "bg-brand-soft font-semibold text-brand" : "bg-wash text-ink-soft hover:text-ink"}`}
              >
                {r.name}
              </Link>
            ))}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {PARTS.map((p) => (
            <div key={p.key}>
              <div className="flex justify-between text-sm">
                <span>{p.label}</span>
                <span className="text-ink-soft">
                  {Math.round(match.parts[p.key] * 100)}% · weight {p.weight}
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-wash">
                <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(match.parts[p.key] * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
        {match.capped && <p className="text-sm text-ink-soft">Score capped at 40%: the ad asks for several more years than you have.</p>}

        {match.marks.length > 0 && (
          <div className="space-y-3">
            {GROUPS.map((g) => {
              const items = match.marks.filter((m) => m.mark === g.mark);
              if (!items.length) return null;
              return (
                <div key={g.mark}>
                  <p className="text-sm font-semibold">{g.title}</p>
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">
                    {items.map((m) => (
                      <li key={m.name} title={m.note}>
                        <span className={g.cls}>{m.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <FitAnalysis jobId={j.id} resumeId={resumeId} />

      <section className="card space-y-3" aria-labelledby="ad">
        <h2 id="ad" className="text-xl font-bold">
          The job ad
        </h2>
        <div className="whitespace-pre-line text-[15px] leading-relaxed" dir="auto">
          {j.description}
        </div>
      </section>
    </div>
  );
}
