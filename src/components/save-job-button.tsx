"use client";

import { useOptimistic, useTransition } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { saveJob } from "@/app/(app)/jobs/actions";

/** Shows "Saved" the instant it's clicked; the server catches up in the background. */
export function SaveJobButton({ jobId, saved }: { jobId: string; saved: boolean }) {
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(saved);
  const [, start] = useTransition();

  if (optimisticSaved) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-have/50 px-3 py-1.5 text-sm font-semibold">
        <BookmarkCheck size={16} aria-hidden /> Saved
      </span>
    );
  }
  return (
    <button
      type="button"
      className="btn py-1.5"
      onClick={() =>
        start(async () => {
          setOptimisticSaved(true);
          const fd = new FormData();
          fd.set("jobId", jobId);
          await saveJob(fd);
        })
      }
    >
      <Bookmark size={16} aria-hidden /> Save
    </button>
  );
}
