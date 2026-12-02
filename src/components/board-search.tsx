"use client";

import { useActionState } from "react";
import { Globe, Loader2 } from "lucide-react";
import { searchBoards, type ScanState } from "@/app/(app)/jobs/actions";

/** Searches LinkedIn, Drushim, AllJobs and JobMaster for the typed title, beyond the jobs already in the feed. */
export function BoardSearch({ q, found }: { q: string; found: number }) {
  const [state, action, pending] = useActionState<ScanState, FormData>(searchBoards, {});
  return (
    <form action={action} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/20 bg-brand-soft p-4">
      <input type="hidden" name="q" value={q} />
      <p className="text-sm" dir="auto">
        {found ? `${found} job${found > 1 ? "s" : ""} in your feed match "${q}".` : `No jobs in your feed match "${q}" yet.`} Look for more on the job boards?
      </p>
      <button className="btn" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Globe size={16} aria-hidden />}
        {pending ? "Starting search…" : "Search the job boards"}
      </button>
      {(state.message || state.error) && (
        <p role="status" className={`w-full rounded-md px-3 py-2 text-sm ${state.error ? "bg-miss/50" : "bg-paper"}`} dir="auto">
          {state.message ?? state.error}
        </p>
      )}
    </form>
  );
}
