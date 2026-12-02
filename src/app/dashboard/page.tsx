import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Per-user page: always rendered on request.
export const instant = false;

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: master } = await supabase
    .from("resumes")
    .select("id, quality, created_at")
    .eq("kind", "master")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!master) redirect("/onboarding");

  const { count: unverified } = await supabase
    .from("facts")
    .select("id", { count: "exact", head: true })
    .eq("verified", false);

  return (
    <main className="w-full bg-wash flex-1">
      <div className="mx-auto max-w-6xl space-y-8 px-5 py-10">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card">
            <p className="text-sm text-ink-soft">Master resume score</p>
            <p className="font-display text-4xl font-bold">{master.quality?.score ?? "—"}</p>
          </div>
          <div className="card">
            <p className="text-sm text-ink-soft">Facts to review</p>
            <p className="font-display text-4xl font-bold">{unverified ?? 0}</p>
            {!!unverified && (
              <Link href="/profile" className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">
                Review facts
              </Link>
            )}
          </div>
          <div className="card">
            <p className="text-sm text-ink-soft">Job feed</p>
            <p className="mt-2 text-sm">New jobs every morning, sorted by distance and match.</p>
            <Link href="/jobs" className="btn mt-3">
              Open jobs
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
