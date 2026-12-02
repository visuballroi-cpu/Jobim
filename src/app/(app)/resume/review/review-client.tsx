"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { ManualAiStep } from "@/components/manual-ai-step";
import { importReview, requestReview, type ReviewState } from "../review-actions";

export function ReviewClient({ resumeId, name, targetRole, fresh }: { resumeId: string; name: string; targetRole: string; fresh?: boolean }) {
  const [state, setState] = useState<ReviewState>({});
  const [pending, start] = useTransition();
  const started = useRef(false);

  // Right after an upload, start the review without another click.
  useEffect(() => {
    if (!fresh || started.current) return;
    started.current = true;
    start(async () => setState(await requestReview(resumeId)));
  }, [fresh, resumeId]);

  return (
    <div className="max-w-2xl card space-y-5">
      <Link href={`/resume?id=${resumeId}`} className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
        Back to My resume
      </Link>
      {fresh && (
        <p className="rounded-md bg-have/40 px-3 py-2 text-sm">
          Your resume is in, and your details and facts are filled in. Now Claude reviews it and suggests a fix for each line.
        </p>
      )}
      <div>
        <h1 className="text-2xl font-bold">{fresh ? "Get Claude's review" : `Get a fresh review: ${name}`}</h1>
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
            {pending ? "Reviewing… this takes about half a minute" : "Review my resume"}
          </button>
          {state.error && <p className="rounded-md bg-miss/50 px-3 py-2 text-sm">{state.error}</p>}
        </>
      )}
    </div>
  );
}
