"use client";

import { useActionState } from "react";
import { uploadResume, type UploadState } from "./actions";

export default function OnboardingPage() {
  const [state, action, pending] = useActionState<UploadState, FormData>(uploadResume, {});

  return (
    <main className="w-full flex-1 bg-wash px-5 py-12">
    <div className="mx-auto max-w-lg card space-y-4">
      <h1 className="text-2xl font-bold">Upload your resume</h1>
      <p className="text-sm text-ink-soft">
        We&apos;ll structure your resume, review it, and build a list of facts (tools, experience, education) for you to confirm.
        Only facts you confirm are ever used when tailoring your resume — the platform never adds anything you don&apos;t have.
      </p>
      <form action={action} className="space-y-3">
        <input type="file" name="file" accept=".pdf,.docx" required className="input" />
        <button className="btn w-full" disabled={pending}>
          {pending ? "Analyzing… (up to a minute)" : "Upload & analyze"}
        </button>
        {state.error && <p role="alert" className="rounded-md bg-miss/50 px-3 py-2 text-sm">{state.error}</p>}
      </form>
    </div>
    </main>
  );
}
