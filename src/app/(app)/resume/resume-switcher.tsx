import Link from "next/link";
import { Plus, Star, Trash2 } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { deleteResume, setPrimary, updateResumeMeta } from "./manage-actions";

type Summary = { id: string; name: string; targetRole: string; primary: boolean; score: number | null };

export function RoleList({ id, roles }: { id: string; roles: string[] }) {
  return (
    <datalist id={id}>
      {roles.map((r) => (
        <option key={r} value={r} />
      ))}
    </datalist>
  );
}

/** One card per saved version, plus a way to add another. */
export function ResumeSwitcher({ resumes, currentId }: { resumes: Summary[]; currentId: string }) {
  return (
    <section aria-label="Your resumes" className="space-y-3">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {resumes.map((r) => {
          const selected = r.id === currentId;
          return (
            <li key={r.id}>
              <Link
                href={`/resume?id=${r.id}`}
                aria-current={selected ? "page" : undefined}
                className={`flex h-full items-start justify-between gap-3 rounded-2xl border bg-paper p-4 transition-colors hover:border-ink-soft ${
                  selected ? "border-brand ring-2 ring-brand/15" : "border-line"
                }`}
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <span className="truncate">{r.name}</span>
                    {r.primary && <Star size={14} className="shrink-0 fill-current" aria-label="Main resume" />}
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-ink-soft">{r.targetRole || "General"}</span>
                </span>
                {r.score !== null && (
                  <span className="shrink-0 rounded bg-wash px-2 py-0.5 text-sm font-semibold" title="Review score">
                    {r.score}%
                  </span>
                )}
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href={`/resume/new?from=${currentId}`}
            className="flex h-full min-h-[76px] items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-paper p-4 font-semibold text-ink-soft transition-colors hover:border-ink-soft hover:text-ink"
          >
            <Plus size={18} aria-hidden /> New resume
          </Link>
        </li>
      </ul>
    </section>
  );
}

/** Rename, retarget, make main, delete. */
export function ResumeSettings({
  id,
  name,
  targetRole,
  primary,
  canDelete,
  roleSuggestions,
}: {
  id: string;
  name: string;
  targetRole: string;
  primary: boolean;
  canDelete: boolean;
  roleSuggestions: string[];
}) {
  return (
    <div className="flex flex-wrap items-start gap-x-4 gap-y-2 border-t border-line pt-3 text-sm">
      <details className="w-full sm:w-auto">
        <summary className="cursor-pointer font-semibold text-ink-soft hover:text-ink">Rename or change role</summary>
        <form action={updateResumeMeta} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <input type="hidden" name="id" value={id} />
          <div>
            <label className="label" htmlFor="meta-name">
              Name
            </label>
            <input id="meta-name" name="name" defaultValue={name} required maxLength={80} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="meta-role">
              Role it&apos;s aimed at
            </label>
            <input id="meta-role" name="targetRole" defaultValue={targetRole} maxLength={120} list="role-list-meta" className="input" placeholder="General" />
            <RoleList id="role-list-meta" roles={roleSuggestions} />
          </div>
          <SubmitButton className="btn" pendingText="Saving…">
            Save
          </SubmitButton>
        </form>
      </details>

      {!primary && (
        <form action={setPrimary}>
          <input type="hidden" name="id" value={id} />
          <SubmitButton className="inline-flex items-center gap-1.5 font-semibold text-ink-soft hover:text-ink" pendingText="Saving…">
            <Star size={14} aria-hidden /> Make this my main resume
          </SubmitButton>
        </form>
      )}

      {canDelete && (
        <details>
          <summary className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-ink-soft hover:text-ink">
            <Trash2 size={14} aria-hidden /> Delete
          </summary>
          <form action={deleteResume} className="mt-2 flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={id} />
            <span>Delete {name}? This can&apos;t be undone.</span>
            <SubmitButton className="btn bg-miss text-ink py-1" pendingText="Deleting…">
              Yes, delete
            </SubmitButton>
          </form>
        </details>
      )}
    </div>
  );
}
