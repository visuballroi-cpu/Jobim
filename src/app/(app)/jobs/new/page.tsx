"use client";

import Link from "next/link";
import { useActionState } from "react";
import { addJob, type AddJobState } from "../actions";

export default function NewJobPage() {
  const [state, action, pending] = useActionState<AddJobState, FormData>(addJob, {});
  return (
    <div className="max-w-2xl card space-y-5">
        <div>
          <Link href="/jobs" className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
            Back to jobs
          </Link>
          <h1 className="mt-2 text-2xl font-bold">Add a job yourself</h1>
          <p className="text-sm text-ink-soft">
            Found a job through a friend, a group or a company site? Paste it here and Jobim scores it like any other.
          </p>
        </div>
        <form action={action} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="label">Job title</span>
            <input name="title" required className="input" dir="auto" />
          </label>
          <label className="space-y-1.5">
            <span className="label">Company</span>
            <input name="company" required className="input" dir="auto" />
          </label>
          <label className="space-y-1.5">
            <span className="label">City (optional)</span>
            <input name="location" className="input" placeholder="Tel Aviv" dir="auto" />
          </label>
          <label className="space-y-1.5">
            <span className="label">Link (optional)</span>
            <input name="url" type="url" className="input" placeholder="https://" />
          </label>
          <label className="space-y-1.5 sm:col-span-2">
            <span className="label">Full job description</span>
            <textarea name="description" required rows={10} className="input" dir="auto" />
          </label>
          {state.error && (
            <p role="alert" className="rounded-md bg-miss/50 px-3 py-2 text-sm sm:col-span-2">
              {state.error}
            </p>
          )}
          <div className="sm:col-span-2">
            <button className="btn" disabled={pending}>
              {pending ? "Adding…" : "Add job"}
            </button>
          </div>
        </form>
    </div>
  );
}
