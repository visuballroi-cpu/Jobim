"use client";

import { useActionState, useState } from "react";

type State = { error?: string };

/**
 * Manual AI mode: copy a prepared prompt → run it in Claude → paste the answer back.
 * Reused by every AI feature until an API key is configured.
 */
export function ManualAiStep({
  prompt,
  action,
  hidden,
  submitLabel,
}: {
  prompt: string;
  action: (prev: State, formData: FormData) => Promise<State>;
  hidden?: Record<string, string>;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState<State, FormData>(action, {});
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
  }

  return (
    <ol className="space-y-6">
      <li className="space-y-2">
        <p className="font-semibold">1. Copy the prompt</p>
        <p className="text-sm text-ink-soft">It already contains your resume and exact instructions. Don&apos;t paste it below; it goes to Claude.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={copy} className="btn">
            {copied ? "Copied" : "Copy prompt"}
          </button>
          <details className="w-full text-sm">
            <summary className="cursor-pointer text-ink-soft">Show prompt</summary>
            <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-md bg-wash p-3 text-xs">{prompt}</pre>
          </details>
        </div>
      </li>
      <li className="space-y-2">
        <p className="font-semibold">2. Run it in Claude</p>
        <p className="text-sm text-ink-soft">
          Open a new chat, paste the prompt and send it. This uses your Claude subscription, at no extra cost.
        </p>
        <a href="https://claude.ai/new" target="_blank" rel="noreferrer" className="btn-quiet">
          Open Claude in a new tab
        </a>
      </li>
      <li className="space-y-2">
        <p className="font-semibold">3. Paste Claude&apos;s reply</p>
        <p className="text-sm text-ink-soft">Wait until Claude finishes answering, copy its whole reply (it starts with a code block), and paste it here.</p>
        <form action={formAction} className="space-y-3">
          {Object.entries(hidden ?? {}).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <textarea
            name="answer"
            required
            rows={8}
            className="input font-mono text-xs"
            placeholder="Paste Claude's reply here (not the prompt)"
          />
          {state.error && (
            <p role="alert" className="rounded-md bg-miss/50 px-3 py-2 text-sm">
              {state.error}
            </p>
          )}
          <button className="btn w-full" disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </button>
        </form>
      </li>
    </ol>
  );
}
