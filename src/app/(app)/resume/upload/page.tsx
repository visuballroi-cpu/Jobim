"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ManualAiStep } from "@/components/manual-ai-step";
import { importParsed, uploadResume, type UploadState } from "./actions";

export default function OnboardingPage() {
  const [state, action, pending] = useActionState<UploadState, FormData>(uploadResume, {});

  return (
    <div className="max-w-2xl card space-y-5">
        <h1 className="text-2xl font-bold">Upload your resume</h1>
        <Link href="/resume" className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
          Back to My resume
        </Link>

        {state.manual ? (
          <>
            <p className="text-sm text-ink-soft">
              Your file is saved. One step left: Claude turns it into a structured resume, a review, and a list of facts
              for you to confirm.
            </p>
            <ManualAiStep
              prompt={state.manual.prompt}
              action={importParsed}
              hidden={{ filePath: state.manual.filePath }}
              submitLabel="Save and review my facts"
            />
            <div className="border-t border-line pt-4 text-sm text-ink-soft">
              Prefer to skip this?{" "}
              <Link href="/resume/edit" className="font-semibold text-ink underline underline-offset-4">
                Fill in your resume yourself
              </Link>{" "}
              in the builder instead.
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-ink-soft">
              We&apos;ll structure your resume, review it, and build a list of facts (tools, experience, education) for you
              to confirm. Only facts you confirm are ever used when tailoring your resume. Jobim never adds anything you
              don&apos;t have.
            </p>
            <form action={action} className="space-y-3">
              <label htmlFor="file" className="label">
                Resume file (PDF or DOCX)
              </label>
              <input id="file" type="file" name="file" accept=".pdf,.docx" required className="input" />
              <button className="btn w-full" disabled={pending}>
                {pending ? "Reading your resume…" : "Upload"}
              </button>
              {state.error && (
                <p role="alert" className="rounded-md bg-miss/50 px-3 py-2 text-sm">
                  {state.error}
                </p>
              )}
            </form>
          </>
        )}
    </div>
  );
}
