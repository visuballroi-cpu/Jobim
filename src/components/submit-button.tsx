"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

/** A form's submit button that reacts the moment it's pressed: spinner + disabled until the server answers. */
export function SubmitButton({
  children,
  pendingText,
  className = "btn",
  ariaLabel,
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  ariaLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} aria-busy={pending} aria-label={ariaLabel}>
      {pending ? (
        <>
          <Loader2 size={16} className="animate-spin" aria-hidden />
          {pendingText ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
