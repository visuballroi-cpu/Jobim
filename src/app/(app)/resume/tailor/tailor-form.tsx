"use client";

import { useActionState } from "react";
import { Loader2, Wand2 } from "lucide-react";
import { tailorAction, type TailorState } from "../tailor-actions";

export function TailorForm({
  resumes,
  baseId,
  role,
  name,
  jobAd,
  fromJob,
  roleSuggestions,
}: {
  resumes: { id: string; name: string }[];
  baseId: string;
  role: string;
  name: string;
  jobAd: string;
  fromJob: boolean;
  roleSuggestions: string[];
}) {
  const [state, action, pending] = useActionState<TailorState, FormData>(tailorAction, {});
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="t-from">
          Start from
        </label>
        <select id="t-from" name="from" defaultValue={baseId} className="input">
          {resumes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="t-role">
          Target role
        </label>
        <input id="t-role" name="role" defaultValue={role} required maxLength={120} list="t-roles" className="input" placeholder="e.g. Customer Success Manager" dir="auto" />
        <datalist id="t-roles">
          {roleSuggestions.map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
      </div>
      <div>
        <label className="label" htmlFor="t-ad">
          Job ad <span className="font-normal text-ink-soft">{fromJob ? "(from the posting)" : "(optional, paste it for a closer fit)"}</span>
        </label>
        <textarea id="t-ad" name="jobAd" defaultValue={jobAd} rows={fromJob ? 6 : 4} className="input text-sm" dir="auto" />
      </div>
      <div>
        <label className="label" htmlFor="t-name">
          Name for the new version <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <input id="t-name" name="name" defaultValue={name} maxLength={80} className="input" placeholder="e.g. CSM version" dir="auto" />
      </div>
      {state.error && <p className="rounded-md bg-miss/50 px-3 py-2 text-sm">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Wand2 size={16} aria-hidden />}
        {pending ? "Tailoring and scoring… about a minute" : "Tailor a copy"}
      </button>
    </form>
  );
}
