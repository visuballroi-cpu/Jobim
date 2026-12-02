"use client";

import { useState } from "react";
import { ArrowDown, Check, X } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { applyBullet, dismissBullet } from "./review-actions";

type Suggestion = { role: string; original: string; improved: string; why: string; needsInput: boolean };

/** One bullet: the original, an editable rewrite, and Apply. Placeholders like [number] must be filled first. */
export function BulletSuggestion({ s }: { s: Suggestion }) {
  const [text, setText] = useState(s.improved);
  const placeholders = text.match(/\[[^\]]+\]/g) ?? [];

  return (
    <li className="rounded-lg border border-line p-4">
      <p className="text-xs font-semibold text-ink-soft">{s.role}</p>
      <p className="mt-2 text-sm text-ink-soft line-through decoration-miss decoration-2">{s.original}</p>
      <ArrowDown size={14} className="my-1.5 text-ink-soft" aria-hidden />
      <form action={applyBullet} className="space-y-2">
        <input type="hidden" name="original" value={s.original} />
        <textarea
          name="improved"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          aria-label="Suggested bullet"
          className="input bg-have/20 text-sm"
        />
        <p className="text-sm text-ink-soft">{s.why}</p>
        {placeholders.length > 0 && (
          <p className="rounded-md bg-close/50 px-3 py-2 text-sm">
            Replace {placeholders.join(", ")} with your real figure, or delete it if you don&apos;t have one. Jobim never fills these in for you.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {placeholders.length === 0 ? (
            <SubmitButton className="btn py-1.5" pendingText="Applying…">
              <Check size={16} aria-hidden /> Apply to my resume
            </SubmitButton>
          ) : (
            <button type="button" className="btn py-1.5" disabled>
              <Check size={16} aria-hidden /> Apply to my resume
            </button>
          )}
          <button formAction={dismissBullet} className="btn-quiet py-1.5">
            <X size={16} aria-hidden /> Keep mine
          </button>
        </div>
      </form>
    </li>
  );
}
