import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { removeSaved, updateStatus } from "./actions";
import { STATUSES } from "./statuses";

// Per-user page: always rendered on request.
export const instant = false;

type App = {
  id: string;
  status: string;
  updated_at: string;
  jobs: { title: string; company_name: string; location: string | null; url: string | null } | null;
};

export default async function SavedPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("id, status, updated_at, jobs(title, company_name, location, url)")
    .order("updated_at", { ascending: false });
  const apps = (data ?? []) as unknown as App[];
  const active = apps.filter((a) => STATUSES.find((s) => s.id === a.status)?.stage !== "closed");
  const closed = apps.filter((a) => STATUSES.find((s) => s.id === a.status)?.stage === "closed");

  const list = (items: App[]) => (
    <ul className="divide-y divide-line rounded-lg border border-line bg-paper">
      {items.map((a) => (
        <li key={a.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-semibold" dir="auto">
              {a.jobs?.url ? (
                <a href={a.jobs.url} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                  {a.jobs.title}
                </a>
              ) : (
                a.jobs?.title
              )}
            </p>
            <p className="text-sm text-ink-soft" dir="auto">
              {a.jobs?.company_name}
              {a.jobs?.location ? `, ${a.jobs.location}` : ""}
            </p>
          </div>
          <form action={updateStatus} className="flex items-center gap-2">
            <input type="hidden" name="id" value={a.id} />
            <select name="status" defaultValue={a.status} className="input w-auto py-1.5" aria-label="Status">
              {STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <button className="btn-quiet py-1.5">Update</button>
          </form>
          <form action={removeSaved}>
            <input type="hidden" name="id" value={a.id} />
            <button className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">Remove</button>
          </form>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Saved jobs</h1>
        <p className="text-ink-soft">Every job you saved, and where it stands. Update the status as things move.</p>
      </div>

      {apps.length === 0 ? (
        <div className="card space-y-3">
          <p className="font-semibold">No saved jobs yet.</p>
          <p className="text-sm text-ink-soft">Save jobs from your feed, or add one you found yourself.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/jobs" className="btn">
              Browse jobs
            </Link>
            <Link href="/jobs/new" className="btn-quiet">
              Add a job yourself
            </Link>
          </div>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold">In progress ({active.length})</h2>
              {list(active)}
            </section>
          )}
          {closed.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold">Closed ({closed.length})</h2>
              {list(closed)}
            </section>
          )}
        </>
      )}
    </div>
  );
}
