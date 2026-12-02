import Link from "next/link";
import { Briefcase, Plus, Search, SlidersHorizontal } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { loadFeed, timeAgo, type FeedRow } from "@/lib/jobs/feed";
import { JobCard } from "@/components/job-card";
import { ScanButton } from "@/components/scan-button";
import { BoardSearch } from "@/components/board-search";
import { EmptyState, PageHeader } from "@/components/ui";

// Per-user page: always rendered on request.
export const instant = false;

const BANDS = [
  { id: "remote", label: "Remote" },
  { id: "15", label: "Within 15 km" },
  { id: "30", label: "15 to 30 km" },
  { id: "50", label: "30 to 50 km" },
  { id: "far", label: "More than 50 km" },
  { id: "unknown", label: "Location not listed" },
] as const;

function bandOf(r: FeedRow): (typeof BANDS)[number]["id"] {
  if (r.job.work_mode === "remote") return "remote";
  const d = r.match.distanceKm;
  if (d === null) return "unknown";
  if (d <= 15) return "15";
  if (d <= 30) return "30";
  if (d <= 50) return "50";
  return "far";
}

function Select({ name, value, options, label }: { name: string; value: string; options: [string, string][]; label: string }) {
  return (
    <select name={name} defaultValue={value} aria-label={label} className="input w-full py-2 pe-8 text-sm sm:w-auto">
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

export default async function JobsPage({ searchParams }: PageProps<"/jobs">) {
  const sp = await searchParams;
  const get = (k: string, d: string) => (typeof sp[k] === "string" ? (sp[k] as string) : d);
  const f = { r: get("r", ""), lang: get("lang", "all"), km: get("km", "any"), min: get("min", "0"), mode: get("mode", "any"), sort: get("sort", "smart"), q: get("q", "") };

  const supabase = await createClient();
  const [feed, { data: lastScan }] = await Promise.all([
    loadFeed(supabase, f.r || null),
    supabase.from("scan_runs").select("status, started_at").order("started_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const q = f.q.toLowerCase();
  let rows = feed.rows
    .filter((r) => (f.lang === "all" ? true : r.job.language === f.lang))
    .filter((r) => (f.mode === "any" ? true : r.job.work_mode === f.mode))
    .filter((r) => r.match.score >= Number(f.min))
    .filter((r) => (f.km === "any" ? true : r.job.work_mode === "remote" || (r.match.distanceKm !== null && r.match.distanceKm <= Number(f.km))))
    .filter((r) => (!q ? true : `${r.job.title} ${r.job.company_name} ${r.job.description}`.toLowerCase().includes(q)));

  if (f.sort === "newest") rows.sort((a, b) => +new Date(b.job.posted_at ?? b.job.created_at) - +new Date(a.job.posted_at ?? a.job.created_at));
  else rows.sort((a, b) => b.match.score - a.match.score);
  rows = rows.slice(0, 200);
  const grouped = f.sort === "smart" && feed.hasHome;
  const filtered = f.lang !== "all" || f.km !== "any" || f.min !== "0" || f.mode !== "any" || !!f.q;

  const scanNote = lastScan
    ? `Last scan ${timeAgo(lastScan.started_at)}${lastScan.status === "running" ? ", still running" : ""}`
    : "No scans yet";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jobs for you"
        description={`${rows.length} ${rows.length === 1 ? "job" : "jobs"} from the last 3 weeks. ${scanNote}.`}
        actions={
          <>
            <Link href="/jobs/new" className="btn-quiet">
              <Plus size={16} aria-hidden /> Add a job
            </Link>
            <ScanButton />
          </>
        }
      />

      {(!feed.profile.targetRoles.length || !feed.hasHome || feed.usingUnverified) && (
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-close/30 p-4 sm:flex-row sm:items-center">
          <div className="flex-1 space-y-0.5 text-sm">
            {!feed.profile.targetRoles.length && <p>Add your target roles so Jobim knows which jobs to scan for.</p>}
            {!feed.hasHome && <p>Add your home city to sort jobs by distance.</p>}
            {feed.usingUnverified && <p>Scores use facts you haven&apos;t confirmed yet. Confirm them for accurate matches.</p>}
          </div>
          <div className="flex gap-2">
            {(!feed.profile.targetRoles.length || !feed.hasHome) && (
              <Link href="/account" className="btn py-1.5">
                Set preferences
              </Link>
            )}
            {feed.usingUnverified && (
              <Link href="/resume" className="btn-quiet py-1.5">
                Confirm facts
              </Link>
            )}
          </div>
        </div>
      )}

      <form className="grid grid-cols-2 items-center gap-2 rounded-2xl border border-line bg-paper p-3 sm:flex sm:flex-wrap">
        <label className="relative col-span-2 w-full">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden />
          <input name="q" defaultValue={f.q} placeholder="Search jobs, e.g. Customer Success Manager" aria-label="Search" className="input py-2 ps-9" />
        </label>
        {feed.resumes.length > 1 && (
          <Select name="r" label="Score against resume" value={feed.resume?.id ?? ""} options={feed.resumes.map((x) => [x.id, `Scored with: ${x.name}`])} />
        )}
        <Select name="sort" label="Sort" value={f.sort} options={[["smart", "Nearest, then best match"], ["match", "Best match"], ["newest", "Newest"]]} />
        <Select name="km" label="Distance" value={f.km} options={[["any", "Any distance"], ["15", "Up to 15 km"], ["30", "Up to 30 km"], ["50", "Up to 50 km"]]} />
        <Select name="min" label="Minimum match" value={f.min} options={[["0", "Any match"], ["50", "50%+ match"], ["70", "70%+ match"], ["85", "85%+ match"]]} />
        <Select name="mode" label="Work mode" value={f.mode} options={[["any", "Any work mode"], ["onsite", "Onsite"], ["hybrid", "Hybrid"], ["remote", "Remote"]]} />
        <Select name="lang" label="Posting language" value={f.lang} options={[["all", "Hebrew & English"], ["he", "Hebrew only"], ["en", "English only"]]} />
        <button className="btn py-2 max-sm:col-span-2">
          <SlidersHorizontal size={16} aria-hidden /> Apply
        </button>
        {filtered && (
          <Link href="/jobs" className="px-2 text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
            Clear
          </Link>
        )}
      </form>

      {f.q.trim().length >= 2 && <BoardSearch key={f.q} q={f.q.trim()} found={rows.length} />}

      <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
        <span>
          <span className="chip-have">Green</span> your resume shows it
        </span>
        <span>
          <span className="chip-unshown">Dashed</span> you have it, this resume doesn&apos;t show it
        </span>
        <span>
          <span className="chip-close">Yellow</span> close to what you have
        </span>
        <span>
          <span className="chip-miss">Pink</span> missing
        </span>
      </p>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Briefcase size={22} aria-hidden />}
          title={filtered ? "No jobs match these filters" : "No jobs yet"}
          body={
            filtered
              ? "Loosen a filter or clear them all to see more jobs."
              : "Set your target roles, then run a scan. New jobs also arrive every morning at 6:00. You can add a job you found yourself, too."
          }
          actions={
            filtered ? (
              <Link href="/jobs" className="btn">
                Clear filters
              </Link>
            ) : (
              <Link href="/jobs/new" className="btn-quiet">
                Add a job yourself
              </Link>
            )
          }
        />
      ) : grouped ? (
        BANDS.map((band) => {
          const inBand = rows.filter((r) => bandOf(r) === band.id);
          if (!inBand.length) return null;
          return (
            <section key={band.id} className="space-y-3" aria-labelledby={`band-${band.id}`}>
              <h2 id={`band-${band.id}`} className="flex items-baseline gap-2 pt-2 text-lg font-bold">
                {band.label}
                <span className="text-sm font-normal text-ink-soft">
                  {inBand.length} {inBand.length === 1 ? "job" : "jobs"}
                </span>
              </h2>
              {inBand.map((r) => (
                <JobCard key={r.job.id} row={r} saved={feed.savedIds.has(r.job.id)} resumeId={feed.resume?.id} />
              ))}
            </section>
          );
        })
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <JobCard key={r.job.id} row={r} saved={feed.savedIds.has(r.job.id)} resumeId={feed.resume?.id} />
          ))}
        </div>
      )}
    </div>
  );
}
