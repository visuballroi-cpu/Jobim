import Link from "next/link";
import { connection } from "next/server";
import { Bookmark, ExternalLink, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/jobs/feed";
import { CompanyAvatar, EmptyState, PageHeader } from "@/components/ui";
import { removeSaved } from "./actions";
import { StatusSelect } from "./status-select";

// Per-user page: always rendered on request.
export const instant = false;

type App = {
  id: string;
  status: string;
  updated_at: string;
  jobs: { title: string; company_name: string; location: string | null; url: string | null } | null;
};

const COLUMNS = [
  { id: "saved", label: "Saved", statuses: ["saved", "resume_ready"], accent: "bg-[#c9d7ff]" },
  { id: "applied", label: "Applied", statuses: ["applied"], accent: "bg-close" },
  { id: "interviewing", label: "Interviewing", statuses: ["screening", "technical_interview", "home_assignment", "final_interview"], accent: "bg-[#e3d2ff]" },
  { id: "offer", label: "Offer", statuses: ["offer", "hired"], accent: "bg-have" },
  { id: "closed", label: "Closed", statuses: ["rejected", "ghosted", "withdrew"], accent: "bg-line" },
];

function Card({ a }: { a: App }) {
  return (
    <li className="rounded-lg border border-line bg-paper p-3 shadow-[0_1px_0_#dfe4ec]">
      <div className="flex items-start gap-2.5">
        <CompanyAvatar name={a.jobs?.company_name ?? "?"} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug" dir="auto">
            {a.jobs?.title}
          </p>
          <p className="truncate text-sm text-ink-soft" dir="auto">
            {a.jobs?.company_name}
          </p>
        </div>
        <form action={removeSaved}>
          <input type="hidden" name="id" value={a.id} />
          <button aria-label="Remove from saved" title="Remove" className="rounded p-1 text-ink-soft hover:bg-wash hover:text-ink">
            <X size={14} aria-hidden />
          </button>
        </form>
      </div>
      <div className="mt-3">
        <StatusSelect id={a.id} status={a.status} />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-ink-soft">
        <span>Updated {timeAgo(a.updated_at)}</span>
        {a.jobs?.url && (
          <a href={a.jobs.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-ink">
            Posting <ExternalLink size={12} aria-hidden />
          </a>
        )}
      </div>
    </li>
  );
}

export default async function SavedPage() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("id, status, updated_at, jobs(title, company_name, location, url)")
    .order("updated_at", { ascending: false });
  const apps = (data ?? []) as unknown as App[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved jobs"
        description="Every job you saved and where it stands. Change a status and the card moves to its column."
        actions={
          <Link href="/jobs/new" className="btn-quiet">
            <Plus size={16} aria-hidden /> Add a job
          </Link>
        }
      />

      {apps.length === 0 ? (
        <EmptyState
          icon={<Bookmark size={22} aria-hidden />}
          title="No saved jobs yet"
          body="Save jobs from your feed to track them here, from first look to offer."
          actions={
            <Link href="/jobs" className="btn">
              Browse jobs
            </Link>
          }
        />
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8">
          <div className="grid min-w-[960px] grid-cols-5 gap-3">
            {COLUMNS.map((col) => {
              const items = apps.filter((a) => col.statuses.includes(a.status));
              return (
                <section key={col.id} aria-labelledby={`col-${col.id}`} className="flex flex-col rounded-xl bg-[#e9edf3] p-2.5">
                  <h2 id={`col-${col.id}`} className="flex items-center gap-2 px-1.5 pb-2.5 pt-1 text-sm font-bold">
                    <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${col.accent}`} />
                    {col.label}
                    <span className="ms-auto rounded-full bg-paper px-2 text-xs font-semibold text-ink-soft">{items.length}</span>
                  </h2>
                  <ul className="flex flex-1 flex-col gap-2">
                    {items.map((a) => (
                      <Card key={a.id} a={a} />
                    ))}
                    {!items.length && <li className="rounded-lg border border-dashed border-[#cfd6e1] px-3 py-6 text-center text-xs text-ink-soft">Nothing here yet</li>}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
