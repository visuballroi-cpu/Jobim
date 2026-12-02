import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

// Per-user page: always rendered on request.
export const instant = false;

type Step = { done: boolean; title: string; body: string; href: string; cta: string };

export default async function Dashboard() {
  const supabase = await createClient();
  const [{ data: profile }, { data: master }, { count: factCount }, { count: verifiedCount }, { count: jobCount }, { count: savedCount }] =
    await Promise.all([
      supabase.from("profiles").select("full_name, target_roles, home_city").maybeSingle(),
      supabase.from("resumes").select("quality").eq("kind", "master").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("facts").select("id", { count: "exact", head: true }),
      supabase.from("facts").select("id", { count: "exact", head: true }).eq("verified", true),
      supabase.from("jobs").select("id", { count: "exact", head: true }),
      supabase.from("applications").select("id", { count: "exact", head: true }),
    ]);

  const firstName = profile?.full_name?.split(" ")[0];
  const steps: Step[] = [
    {
      done: !!profile?.target_roles?.length && !!profile?.home_city,
      title: "Tell Jobim what you're looking for",
      body: "Target roles and your home city. That's what the daily scan searches for and how jobs are sorted.",
      href: "/account",
      cta: "Set search preferences",
    },
    {
      done: !!master,
      title: "Add your resume",
      body: "Jobim reviews it and lists your skills and experience. This is what match scores are based on.",
      href: "/resume/upload",
      cta: "Upload resume",
    },
    {
      done: (verifiedCount ?? 0) > 0,
      title: "Confirm your facts",
      body: "Tick what's true and set your real level. Only confirmed facts are ever used for matching and tailoring.",
      href: "/resume",
      cta: "Review facts",
    },
    {
      done: (jobCount ?? 0) > 0,
      title: "Get your first matches",
      body: "Run a scan or wait for tomorrow morning's. You can also add a job you found yourself.",
      href: "/jobs",
      cta: "Go to jobs",
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">{firstName ? `Welcome back, ${firstName}` : "Welcome to Jobim"}</h1>
        <p className="mt-1 text-ink-soft">Your job search in one place: matches, your resume, and every application.</p>
      </div>

      {doneCount < steps.length && (
        <section className="card space-y-4" aria-labelledby="getting-started">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="getting-started" className="text-xl font-bold">
              Getting started
            </h2>
            <span className="text-sm text-ink-soft">
              {doneCount} of {steps.length} done
            </span>
          </div>
          <ol className="divide-y divide-line">
            {steps.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                <span
                  aria-hidden
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${
                    s.done ? "bg-have" : "border border-line"
                  }`}
                >
                  {s.done ? "✓" : i + 1}
                </span>
                <div className="flex-1">
                  <p className={`font-semibold ${s.done ? "text-ink-soft line-through" : ""}`}>{s.title}</p>
                  {!s.done && <p className="text-sm text-ink-soft">{s.body}</p>}
                </div>
                {!s.done && (
                  <Link href={s.href} className="btn-quiet shrink-0">
                    {s.cta}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-label="At a glance" className="grid gap-4 sm:grid-cols-3">
        <Link href="/jobs" className="card block hover:border-ink">
          <p className="text-sm text-ink-soft">Jobs in your feed</p>
          <p className="font-display text-4xl font-bold">{jobCount ?? 0}</p>
        </Link>
        <Link href="/saved" className="card block hover:border-ink">
          <p className="text-sm text-ink-soft">Saved jobs</p>
          <p className="font-display text-4xl font-bold">{savedCount ?? 0}</p>
        </Link>
        <Link href="/resume" className="card block hover:border-ink">
          <p className="text-sm text-ink-soft">Resume score</p>
          <p className="font-display text-4xl font-bold">{master?.quality?.score ?? "—"}</p>
          {master && (factCount ?? 0) > (verifiedCount ?? 0) && (
            <p className="text-sm text-ink-soft">{(factCount ?? 0) - (verifiedCount ?? 0)} facts to confirm</p>
          )}
        </Link>
      </section>

      <section aria-labelledby="what-you-can-do" className="space-y-4">
        <h2 id="what-you-can-do" className="text-xl font-bold">
          What you can do in Jobim
        </h2>
        <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          <div>
            <dt className="font-bold">
              <Link href="/jobs" className="underline-offset-4 hover:underline">
                Browse matched jobs
              </Link>
            </dt>
            <dd className="text-ink-soft">New jobs every morning, sorted by distance and match, with every requirement marked.</dd>
          </div>
          <div>
            <dt className="font-bold">
              <Link href="/jobs/new" className="underline-offset-4 hover:underline">
                Add a job you found
              </Link>
            </dt>
            <dd className="text-ink-soft">From a friend or a group. Jobim scores it like any other.</dd>
          </div>
          <div>
            <dt className="font-bold">
              <Link href="/saved" className="underline-offset-4 hover:underline">
                Track your applications
              </Link>
            </dt>
            <dd className="text-ink-soft">Saved, applied, interviewing, offer. Update the status as things move.</dd>
          </div>
          <div>
            <dt className="font-bold">
              <Link href="/resume" className="underline-offset-4 hover:underline">
                Improve your resume
              </Link>
            </dt>
            <dd className="text-ink-soft">A review with concrete fixes, and a list of facts that keeps tailoring honest.</dd>
          </div>
        </dl>
        <p className="text-sm text-ink-soft">Coming next: resume tailoring per job, interview prep, and salary ranges.</p>
      </section>
    </div>
  );
}
