import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { scoreJob, type MatchResult } from "@/lib/match/score";
import { ScanButton } from "@/components/scan-button";
import { saveJob } from "./actions";

// Per-user page: always rendered on request.
export const instant = false;

type Job = {
  id: string;
  source: string;
  url: string | null;
  title: string;
  company_name: string;
  location: string | null;
  lat: number | null;
  lng: number | null;
  work_mode: string | null;
  language: string | null;
  description: string;
  skills: string[];
  posted_at: string | null;
  created_at: string;
  dedupe_hash: string;
};

type Row = { job: Job; match: MatchResult };

const BANDS = [
  { id: "remote", label: "Remote" },
  { id: "15", label: "Within 15 km" },
  { id: "30", label: "15 to 30 km" },
  { id: "50", label: "30 to 50 km" },
  { id: "far", label: "More than 50 km" },
  { id: "unknown", label: "Location not listed" },
] as const;

function bandOf(r: Row): (typeof BANDS)[number]["id"] {
  if (r.job.work_mode === "remote") return "remote";
  const d = r.match.distanceKm;
  if (d === null) return "unknown";
  if (d <= 15) return "15";
  if (d <= 30) return "30";
  if (d <= 50) return "50";
  return "far";
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 36e5).toISOString();
}

function ago(iso: string | null): string {
  if (!iso) return "";
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 36e5);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

const SOURCE_LABEL: Record<string, string> = { linkedin: "LinkedIn", drushim: "Drushim", manual: "Added by you" };

function JobCard({ row, saved }: { row: Row; saved: boolean }) {
  const { job, match } = row;
  return (
    <article className="card flex flex-col gap-4 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1 space-y-3">
        <div>
          <h3 className="text-lg font-bold leading-snug" dir="auto">
            {job.url ? (
              <a href={job.url} target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">
                {job.title}
              </a>
            ) : (
              job.title
            )}
          </h3>
          <p className="text-sm text-ink-soft" dir="auto">
            {job.company_name}
            {job.location ? `, ${job.location}` : ""}
            {match.distanceKm !== null && job.work_mode !== "remote" ? ` (${match.distanceKm} km)` : ""}
          </p>
          <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-ink-soft">
            <span>{SOURCE_LABEL[job.source] ?? job.source}</span>
            <span>{ago(job.posted_at ?? job.created_at)}</span>
            {job.work_mode && <span className="capitalize">{job.work_mode}</span>}
            <span>{job.language === "he" ? "Hebrew posting" : "English posting"}</span>
          </p>
        </div>
        {match.marks.length > 0 ? (
          <ul className="flex flex-wrap gap-x-2 gap-y-1.5 text-sm" aria-label="Requirements">
            {match.marks.map((m) => (
              <li key={m.name} title={m.mark === "have" ? "You have it" : m.mark === "close" ? m.note : "Missing"}>
                <span className={`mark-${m.mark}`}>{m.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">No specific tools recognized in this posting.</p>
        )}
        {match.capped && <p className="text-xs text-ink-soft">Score capped: the posting asks for several more years than you have.</p>}
      </div>
      <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end">
        <div className="text-right">
          <p className="font-display text-3xl font-extrabold leading-none">{match.score}%</p>
          <p className="text-xs text-ink-soft">match</p>
        </div>
        {saved ? (
          <span className="rounded-md bg-have/60 px-3 py-1.5 text-sm font-semibold">Saved</span>
        ) : (
          <form action={saveJob}>
            <input type="hidden" name="jobId" value={job.id} />
            <button className="btn-quiet py-1.5">Save</button>
          </form>
        )}
      </div>
    </article>
  );
}

function Select({ name, value, options, label }: { name: string; value: string; options: [string, string][]; label: string }) {
  return (
    <label className="space-y-1 text-sm">
      <span className="label">{label}</span>
      <select name={name} defaultValue={value} className="input py-2">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

export default async function JobsPage({ searchParams }: PageProps<"/jobs">) {
  const sp = await searchParams;
  const get = (k: string, d: string) => (typeof sp[k] === "string" ? (sp[k] as string) : d);
  const f = { lang: get("lang", "all"), km: get("km", "any"), min: get("min", "0"), mode: get("mode", "any"), sort: get("sort", "smart"), q: get("q", "") };

  const supabase = await createClient();
  const since = daysAgoIso(21);
  const [{ data: jobs }, { data: facts }, { data: profile }, { data: apps }, { data: lastScan }] = await Promise.all([
    supabase.from("jobs").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(500),
    supabase.from("facts").select("kind, label, years, verified"),
    supabase.from("profiles").select("*").maybeSingle(),
    supabase.from("applications").select("job_id"),
    supabase.from("scan_runs").select("source, status, jobs_saved, started_at, error").order("started_at", { ascending: false }).limit(2),
  ]);

  const verified = (facts ?? []).filter((x) => x.verified);
  const usingUnverified = verified.length === 0 && (facts ?? []).length > 0;
  const matchProfile = {
    facts: (verified.length ? verified : facts ?? []).map((x) => ({ kind: x.kind, label: x.label, years: x.years })),
    targetRoles: profile?.target_roles ?? [],
    workModes: profile?.work_modes ?? [],
    jobLanguages: profile?.job_languages ?? [],
    homeLat: profile?.home_lat ?? null,
    homeLng: profile?.home_lng ?? null,
    maxDistanceKm: profile?.max_distance_km ?? null,
  };
  const excluded = new Set<string>((profile?.excluded_companies ?? []).map((c: string) => c.toLowerCase()));
  const savedIds = new Set((apps ?? []).map((a) => a.job_id));

  // Same job on several boards → keep the copy with the fullest description.
  const byHash = new Map<string, Job>();
  for (const j of (jobs ?? []) as Job[]) {
    const prev = byHash.get(j.dedupe_hash);
    if (!prev || j.description.length > prev.description.length) byHash.set(j.dedupe_hash, j);
  }

  const q = f.q.toLowerCase();
  let rows: Row[] = [...byHash.values()]
    .filter((j) => !excluded.has(j.company_name.toLowerCase()))
    .map((job) => ({ job, match: scoreJob(job, matchProfile) }))
    .filter((r) => (f.lang === "all" ? true : r.job.language === f.lang))
    .filter((r) => (f.mode === "any" ? true : r.job.work_mode === f.mode))
    .filter((r) => r.match.score >= Number(f.min))
    .filter((r) => (f.km === "any" ? true : r.job.work_mode === "remote" || (r.match.distanceKm !== null && r.match.distanceKm <= Number(f.km))))
    .filter((r) => (!q ? true : `${r.job.title} ${r.job.company_name} ${r.job.description}`.toLowerCase().includes(q)));

  if (f.sort === "newest") rows.sort((a, b) => +new Date(b.job.posted_at ?? b.job.created_at) - +new Date(a.job.posted_at ?? a.job.created_at));
  else rows.sort((a, b) => b.match.score - a.match.score);

  const hasHome = matchProfile.homeLat !== null;
  const grouped = f.sort === "smart" && hasHome;
  rows = rows.slice(0, 200);

  return (
    <main className="w-full flex-1 bg-wash">
      <div className="mx-auto max-w-6xl space-y-6 px-5 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Jobs for you</h1>
            <p className="text-ink-soft">
              {rows.length} jobs from the last 3 weeks
              {lastScan?.[0] ? `. Last scan ${ago(lastScan[0].started_at)}` : ". No scans yet"}
              {lastScan?.[0]?.status === "running" ? " (still running)" : ""}.
            </p>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <Link href="/jobs/new" className="btn-quiet">
              Add a job yourself
            </Link>
            <ScanButton />
          </div>
        </div>

        {(!matchProfile.targetRoles.length || !hasHome || usingUnverified) && (
          <div className="rounded-lg border border-line bg-close/40 px-4 py-3 text-sm">
            {!matchProfile.targetRoles.length && <p>Add your target roles on your profile, so Jobim knows which jobs to scan for.</p>}
            {!hasHome && <p>Add your home city on your profile to sort jobs by distance.</p>}
            {usingUnverified && <p>Scores use facts you haven&apos;t confirmed yet. Confirm them on your profile for accurate matches.</p>}{" "}
            <Link href="/profile" className="font-semibold underline underline-offset-4">
              Go to profile
            </Link>
          </div>
        )}

        <form className="grid gap-3 rounded-lg border border-line bg-paper p-4 sm:grid-cols-3 lg:grid-cols-6">
          <label className="space-y-1 text-sm sm:col-span-3 lg:col-span-2">
            <span className="label">Search</span>
            <input name="q" defaultValue={f.q} placeholder="Title, company or keyword" className="input py-2" />
          </label>
          <Select name="sort" label="Sort" value={f.sort} options={[["smart", "Distance, then match"], ["match", "Best match"], ["newest", "Newest"]]} />
          <Select name="km" label="Distance" value={f.km} options={[["any", "Any distance"], ["15", "Up to 15 km"], ["30", "Up to 30 km"], ["50", "Up to 50 km"]]} />
          <Select name="lang" label="Posting language" value={f.lang} options={[["all", "All"], ["he", "Hebrew"], ["en", "English"]]} />
          <Select name="min" label="Minimum match" value={f.min} options={[["0", "Any"], ["50", "50%+"], ["70", "70%+"], ["85", "85%+"]]} />
          <Select name="mode" label="Work mode" value={f.mode} options={[["any", "Any"], ["onsite", "Onsite"], ["hybrid", "Hybrid"], ["remote", "Remote"]]} />
          <div className="flex items-end sm:col-span-3 lg:col-span-5">
            <button className="btn">Apply filters</button>
          </div>
        </form>

        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
          <span>
            <span className="mark-have">Green</span> you have it
          </span>
          <span>
            <span className="mark-close">Yellow</span> close to what you have
          </span>
          <span>
            <span className="mark-miss">Pink</span> missing
          </span>
        </p>

        {rows.length === 0 ? (
          <div className="card text-center">
            <p className="font-semibold">No jobs match yet.</p>
            <p className="mt-1 text-sm text-ink-soft">
              Run a scan, loosen the filters, or add a job you found yourself. The daily scan runs every morning at 6:00.
            </p>
          </div>
        ) : grouped ? (
          BANDS.map((band) => {
            const inBand = rows.filter((r) => bandOf(r) === band.id);
            if (!inBand.length) return null;
            return (
              <section key={band.id} className="space-y-3">
                <h2 className="text-xl font-bold">
                  {band.label} <span className="text-base font-normal text-ink-soft">({inBand.length})</span>
                </h2>
                {inBand.map((r) => (
                  <JobCard key={r.job.id} row={r} saved={savedIds.has(r.job.id)} />
                ))}
              </section>
            );
          })
        ) : (
          <div className="space-y-3">
            {rows.map((r) => (
              <JobCard key={r.job.id} row={r} saved={savedIds.has(r.job.id)} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
