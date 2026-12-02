import Link from "next/link";
import { connection } from "next/server";
import { Bookmark, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader } from "@/components/ui";
import { SavedBoard, type App } from "./board";

// Per-user page: always rendered on request.
export const instant = false;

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
        description="Every job you saved and where it stands. Drag a card to another column, or pick the exact stage from its menu."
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
        <SavedBoard apps={apps} />
      )}
    </div>
  );
}
