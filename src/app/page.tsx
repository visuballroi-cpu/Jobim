import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Per-user page: always rendered on request.
export const instant = false;

export default async function Home() {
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
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <div className="text-sm text-slate-500">Master resume score</div>
          <div className="text-3xl font-bold">{master.quality?.score ?? "—"}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Facts awaiting your review</div>
          <div className="text-3xl font-bold">{unverified ?? 0}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Job feed</div>
          <div className="text-sm mt-2 text-slate-600">Coming in sprint 2</div>
        </div>
      </div>
      <Link href="/profile" className="btn">Go to profile & resume review</Link>
    </div>
  );
}
