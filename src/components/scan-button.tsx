"use client";

import { useActionState } from "react";
import { RefreshCw } from "lucide-react";
import { scanNow, type ScanState } from "@/app/(app)/jobs/actions";

export function ScanButton() {
  const [state, action, pending] = useActionState<ScanState>(scanNow, {});
  return (
    <form action={action} className="relative">
      <button className="btn" disabled={pending}>
        <RefreshCw size={16} className={pending ? "animate-spin" : ""} aria-hidden />
        {pending ? "Starting scan…" : "Scan now"}
      </button>
      {(state.message || state.error) && (
        <p
          role="status"
          className={`absolute right-0 top-full z-10 mt-2 w-72 rounded-lg border border-line px-3 py-2 text-sm shadow-lg ${
            state.message ? "bg-have" : "bg-miss"
          }`}
        >
          {state.message ?? state.error}
        </p>
      )}
    </form>
  );
}
