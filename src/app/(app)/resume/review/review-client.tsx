"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { ManualAiStep } from "@/components/manual-ai-step";
import { importReview, requestReview, type ReviewState } from "../review-actions";

export function ReviewClient({ resumeId, name, targetRole }: { resumeId: string; name: string; targetRole: string }) {
  const [state, setState] = useState<ReviewState>({});
  const [pending, start] = useTransition();

  return (
    <div className="max-w-2xl card space-y-5">
      <Link href={`/resume?id=${resumeId}`} className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
        Back to My resume
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Get a fresh review: {name}</h1>
        <p className="mt-1 text-ink-soft">
          Reviews your current resume, including any edits you made, and suggests a stronger version of each bullet that
          needs it. Suggestions use only what&apos;s already in your resume.
          {targetRole && ` The review is aimed at the role you set for this version: ${targetRole}.`}
        </p>
      </div>

      {state.manual ? (
        <ManualAiStep prompt={state.manual.prompt} action={importReview} hidden={{ resumeId }} submitLabel="Save review" />
      ) : (
        <>
          <button type="button" className="btn" disabled={pending} onClick={() => start(async () => setState(await requestReview(resumeId)))}>
            {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />}
            {pending ? "Preparing…" : "Review my resume"}
          </button>
          {state.error && <p className="rounded-md bg-miss/50 px-3 py-2 text-sm">{state.error}</p>}
        </>
      )}
    </div>
  );
}
