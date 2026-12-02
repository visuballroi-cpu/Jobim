"use client";

import { useActionState } from "react";
import { uploadResume, type UploadState } from "./actions";

export default function OnboardingPage() {
  const [state, action, pending] = useActionState<UploadState, FormData>(uploadResume, {});

  return (
    <div className="mx-auto max-w-lg card space-y-4">
      <h1 className="text-xl font-bold">Upload your resume</h1>
      <p className="text-sm text-slate-600">
        We&apos;ll structure your resume, review it, and build a list of facts (tools, experience, education) for you to confirm.
        Only facts you confirm are ever used when tailoring your resume — the platform never adds anything you don&apos;t have.
      </p>
      <form action={action} className="space-y-3">
        <input type="file" name="file" accept=".pdf,.docx" required className="input" />
        <button className="btn w-full" disabled={pending}>
          {pending ? "Analyzing… (up to a minute)" : "Upload & analyze"}
        </button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </form>
    </div>
  );
}
