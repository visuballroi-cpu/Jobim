"use client";

import { useActionState } from "react";
import { scanNow, type ScanState } from "@/app/(app)/jobs/actions";

export function ScanButton() {
  const [state, action, pending] = useActionState<ScanState>(scanNow, {});
  return (
    <form action={action} className="space-y-2">
      <button className="btn-quiet" disabled={pending}>
        {pending ? "Starting scan…" : "Scan for new jobs now"}
      </button>
      {state.message && <p className="max-w-xs rounded-md bg-have/50 px-3 py-2 text-sm">{state.message}</p>}
      {state.error && <p className="max-w-xs rounded-md bg-miss/50 px-3 py-2 text-sm">{state.error}</p>}
    </form>
  );
}
