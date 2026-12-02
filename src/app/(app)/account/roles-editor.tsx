"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, Sparkles, X } from "lucide-react";
import { suggestRolesAction, type RolesState } from "./actions";

/** Target roles as removable chips, plus AI suggestions of similar titles. Submits as one comma list. */
export function RolesEditor({ initial }: { initial: string[] }) {
  const [roles, setRoles] = useState(initial);
  const [draft, setDraft] = useState("");
  const [ideas, setIdeas] = useState<RolesState>({});
  const [pending, start] = useTransition();

  const add = (raw: string) => {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
    setRoles((r) => [...r, ...parts.filter((p) => !r.some((x) => x.toLowerCase() === p.toLowerCase()))]);
  };

  return (
    <div className="space-y-3">
      <input type="hidden" name="target_roles" value={roles.join(", ")} />
      {roles.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Your target roles">
          {roles.map((r) => (
            <li key={r} className="inline-flex items-center gap-1 rounded-full bg-brand-soft py-1 pe-1.5 ps-3 text-sm font-medium text-brand" dir="auto">
              {r}
              <button type="button" onClick={() => setRoles((x) => x.filter((y) => y !== r))} className="rounded-full p-0.5 hover:bg-brand/10" aria-label={`Remove ${r}`}>
                <X size={14} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-soft">No roles yet. Add the job titles you want Jobim to search for.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(draft);
              setDraft("");
            }
          }}
          className="input min-w-0 flex-1"
          placeholder="e.g. Customer Success Manager, ראש צוות תמיכה"
          aria-label="Add a role"
          dir="auto"
        />
        <button
          type="button"
          className="btn-quiet"
          disabled={!draft.trim()}
          onClick={() => {
            add(draft);
            setDraft("");
          }}
        >
          <Plus size={16} aria-hidden /> Add
        </button>
        <button type="button" className="btn-quiet" disabled={pending} onClick={() => start(async () => setIdeas(await suggestRolesAction(roles)))}>
          {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />}
          {pending ? "Finding similar roles…" : "Suggest similar roles"}
        </button>
      </div>
      <p className="text-sm text-ink-soft">Each title is searched separately. Adding the Hebrew title too finds more Hebrew postings.</p>

      {ideas.error && <p className="rounded-md bg-miss/50 px-3 py-2 text-sm">{ideas.error}</p>}
      {ideas.roles && (
        <div className="rounded-2xl border border-line bg-wash p-4">
          <p className="text-sm font-semibold">Roles your experience fits</p>
          <ul className="mt-2 space-y-2">
            {ideas.roles.map((s) => {
              const added = roles.some((r) => r.toLowerCase() === s.title.toLowerCase());
              return (
                <li key={s.title} className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-paper p-3">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {s.title} <span className="text-ink-soft" dir="rtl">{s.titleHe}</span>
                    </p>
                    <p className="text-sm text-ink-soft">{s.why}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" className="btn-quiet px-3 py-1.5" disabled={added} onClick={() => add(s.title)}>
                      {added ? "Added" : "Add"}
                    </button>
                    <button type="button" className="btn-quiet px-3 py-1.5" onClick={() => add(`${s.title}, ${s.titleHe}`)} title="Add the English and Hebrew titles">
                      + Hebrew
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-sm text-ink-soft">Added roles are searched after you save.</p>
        </div>
      )}
    </div>
  );
}
