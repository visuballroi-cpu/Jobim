"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { ManualAiStep } from "@/components/manual-ai-step";
import { importReview, requestReview, type ReviewState } from "../review-actions";

export default function ReviewPage() {
  const [state, setState] = useState<ReviewState>({});
  const [pending, start] = useTransition();

  return (
    <div className="max-w-2xl card space-y-5">
      <Link href="/resume" className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
        Back to My resume
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Get a fresh review</h1>
        <p className="mt-1 text-ink-soft">
          Reviews your current resume, including any edits you made, and suggests a stronger version of each bullet that
          needs it. Suggestions use only what&apos;s already in your resume.
        </p>
      </div>

      {state.manual ? (
        <ManualAiStep prompt={state.manual.prompt} action={importReview} submitLabel="Save review" />
      ) : (
        <>
          <button type="button" className="btn" disabled={pending} onClick={() => start(async () => setState(await requestReview()))}>
            {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />}
            {pending ? "Preparing…" : "Review my resume"}
          </button>
          {state.error && <p className="rounded-md bg-miss/50 px-3 py-2 text-sm">{state.error}</p>}
        </>
      )}
    </div>
  );
}
