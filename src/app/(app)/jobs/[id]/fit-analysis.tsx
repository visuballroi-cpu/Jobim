"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, ScanSearch } from "lucide-react";
import { analyzeFit, type FitState } from "./actions";

const STATUS = {
  shown: { label: "Your resume shows it", cls: "chip-have" },
  unshown: { label: "You have it, not shown", cls: "chip-unshown" },
  partial: { label: "Partly there", cls: "chip-close" },
  missing: { label: "Missing", cls: "chip-miss" },
} as const;

/** Reads the whole job ad with AI and checks every requirement against the chosen resume. */
export function FitAnalysis({ jobId, resumeId }: { jobId: string; resumeId: string | null }) {
  const [state, setState] = useState<FitState>({});
  const [pending, start] = useTransition();
  const ran = useRef(false);
  const run = () => start(async () => setState(await analyzeFit(jobId, resumeId)));

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    run();
  });

  const reqs = state.fit?.requirements ?? [];
  const counts = { shown: 0, unshown: 0, partial: 0, missing: 0 };
  reqs.forEach((r) => counts[r.status]++);

  return (
    <section className="card space-y-4" aria-labelledby="fit">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="fit" className="text-xl font-bold">
            Every requirement in the ad
          </h2>
          <p className="text-sm text-ink-soft">Read from the full job ad and checked line by line against this resume and your confirmed facts.</p>
        </div>
        {!pending && (
          <button type="button" className="btn-quiet" onClick={run}>
            <ScanSearch size={16} aria-hidden /> Read again
          </button>
        )}
      </div>

      {pending && (
        <p className="inline-flex items-center gap-2 text-sm text-ink-soft">
          <Loader2 size={16} className="animate-spin" aria-hidden /> Reading the job ad…
        </p>
      )}
      {state.error && <p className="rounded-md bg-miss/50 px-3 py-2 text-sm">{state.error}</p>}

      {state.fit && !pending && (
        <>
          <p className="rounded-xl bg-wash p-4 text-sm">{state.fit.summary}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
            <span>
              <b className="text-ink">{counts.shown}</b> shown
            </span>
            <span>
              <b className="text-ink">{counts.unshown}</b> you have but not shown
            </span>
            <span>
              <b className="text-ink">{counts.partial}</b> partly there
            </span>
            <span>
              <b className="text-ink">{counts.missing}</b> missing
            </span>
          </p>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {reqs.map((r, i) => (
              <li key={i} className="flex flex-wrap items-start gap-3 p-3 sm:flex-nowrap">
                <span className={`${STATUS[r.status].cls} shrink-0`}>{STATUS[r.status].label}</span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {r.requirement}
                    {r.importance === "nice" && <span className="ms-2 text-xs font-normal text-ink-soft">advantage</span>}
                  </p>
                  {r.evidence && <p className="text-sm text-ink-soft">{r.evidence}</p>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
