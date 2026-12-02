import { loadResume } from "@/lib/resume/store";
import Link from "next/link";
import { ArrowRight, Bookmark, Briefcase, Check, FileText, Target } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { loadFeed } from "@/lib/jobs/feed";
import { JobCard } from "@/components/job-card";
import { EmptyState, PageHeader } from "@/components/ui";

// Per-user page: always rendered on request.
export const instant = false;

type Step = { done: boolean; title: string; body: string; href: string; cta: string };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en", { hour: "numeric", hour12: false, timeZone: "Asia/Jerusalem" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function Dashboard() {
  const supabase = await createClient();
  const [feed, { data: profile }, { data: master }, { count: factCount }, { count: verifiedCount }, { count: savedCount }, { count: appliedCount }] =
    await Promise.all([
      loadFeed(supabase),
      supabase.from("profiles").select("full_name, target_roles, home_city").maybeSingle(),
      loadResume(supabase).then((r) => ({ data: r.current })),
      supabase.from("facts").select("id", { count: "exact", head: true }),
      supabase.from("facts").select("id", { count: "exact", head: true }).eq("verified", true),
      supabase.from("applications").select("id", { count: "exact", head: true }),
      supabase.from("applications").select("id", { count: "exact", head: true }).not("status", "in", "(saved,resume_ready)"),
    ]);

  const firstName = profile?.full_name?.split(" ")[0];
  const steps: Step[] = [
    {
      done: !!profile?.target_roles?.length && !!profile?.home_city,
      title: "Tell Jobim what you're looking for",
      body: "Your target roles and home city. That's what the daily scan searches for, and how jobs are sorted.",
      href: "/account",
      cta: "Set search preferences",
    },
    {
      done: !!master,
      title: "Add your resume",
      body: "Fill in your details or upload an existing resume. Match scores are based on it, and you can download it in six designs.",
      href: "/resume",
      cta: "Add my resume",
    },
    {
      done: (verifiedCount ?? 0) > 0,
      title: "Confirm your facts",
      body: "Tick what's true and set your real level. Only confirmed facts are used for matching and tailoring.",
      href: "/resume",
      cta: "Review facts",
    },
    {
      done: feed.rows.length > 0,
      title: "Get your first matches",
      body: "Run a scan, or wait for tomorrow morning's. You can also add a job you found yourself.",
      href: "/jobs",
      cta: "Go to jobs",
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const top = [...feed.rows].sort((a, b) => b.match.score - a.match.score).slice(0, 3);
  const strong = feed.rows.filter((r) => r.match.score >= 75).length;

  const stats = [
    { label: "Jobs in your feed", value: feed.rows.length, sub: strong ? `${strong} strong matches` : "Updated every morning", href: "/jobs", icon: Briefcase },
    { label: "Saved jobs", value: savedCount ?? 0, sub: `${appliedCount ?? 0} applied`, href: "/saved", icon: Bookmark },
    {
      label: "Resume score",
      value: master?.quality?.score ?? "—",
      sub: master ? `${(factCount ?? 0) - (verifiedCount ?? 0)} facts to confirm` : "No resume yet",
      href: "/resume",
      icon: FileText,
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title={firstName ? `${greeting()}, ${firstName}` : greeting()} description="Here's where your job search stands today." />

      {next && (
        <section className="overflow-hidden rounded-2xl bg-brand text-white" aria-labelledby="next-step">
          <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <p className="text-sm text-white/70">
                Getting started, step {doneCount + 1} of {steps.length}
              </p>
              <h2 id="next-step" className="mt-1 text-2xl font-bold">
                {next.title}
              </h2>
              <p className="mt-2 max-w-xl text-white/80">{next.body}</p>
              <Link href={next.href} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand hover:bg-brand-soft">
                {next.cta} <ArrowRight size={16} aria-hidden />
              </Link>
            </div>
            <ol className="space-y-2.5">
              {steps.map((s) => (
                <li key={s.title} className="flex items-center gap-3 text-sm">
                  <span
                    aria-hidden
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                      s.done ? "bg-white text-brand" : s === next ? "border-2 border-white" : "border border-white/35"
                    }`}
                  >
                    {s.done && <Check size={14} strokeWidth={3} />}
                  </span>
                  <span className={s.done ? "text-white/60 line-through" : s === next ? "font-semibold" : "text-white/80"}>{s.title}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="h-1.5 bg-white/10" aria-hidden>
            <div className="h-full bg-white" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
        </section>
      )}

      <section aria-label="At a glance" className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, sub, href, icon: Icon }) => (
          <Link key={label} href={href} className="group rounded-2xl border border-line bg-paper p-5 transition-colors hover:border-brand/40">
            <div className="flex items-center justify-between text-ink-soft">
              <span className="text-sm font-semibold">{label}</span>
              <Icon size={18} aria-hidden />
            </div>
            <p className="mt-3 text-4xl font-bold tracking-tight">{value}</p>
            <p className="mt-1 text-sm text-ink-soft">{sub}</p>
          </Link>
        ))}
      </section>

      <section className="space-y-3" aria-labelledby="top-matches">
        <div className="flex items-baseline justify-between">
          <h2 id="top-matches" className="text-xl font-bold">
            Your best matches
          </h2>
          {top.length > 0 && (
            <Link href="/jobs?sort=match" className="inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline">
              See all jobs <ArrowRight size={14} aria-hidden />
            </Link>
          )}
        </div>
        {top.length ? (
          <div className="grid gap-3">
            {top.map((r) => (
              <JobCard key={r.job.id} row={r} saved={feed.savedIds.has(r.job.id)} resumeId={feed.resume?.id} compact />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Target size={22} aria-hidden />}
            title="Your matches will show up here"
            body="Set your target roles and run your first scan. The best fits rise to the top."
            actions={
              <Link href="/jobs" className="btn">
                Go to jobs
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}
