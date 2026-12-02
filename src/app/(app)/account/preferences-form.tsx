"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { savePreferences, type PrefsState } from "./actions";
import { RolesEditor } from "./roles-editor";
import Link from "next/link";

type Profile = {
  target_roles?: string[] | null;
  seniority?: string | null;
  home_city?: string | null;
  home_lat?: number | null;
  max_distance_km?: number | null;
  work_modes?: string[] | null;
  job_languages?: string[] | null;
  salary_min?: number | null;
  salary_max?: number | null;
  excluded_companies?: string[] | null;
} | null;

/** A checkbox that looks like a toggle button. */
function Chip({ name, value, label, checked }: { name: string; value: string; label: string; checked: boolean }) {
  return (
    <label className="cursor-pointer">
      <input type="checkbox" name={name} value={value} defaultChecked={checked} className="peer sr-only" />
      <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 py-1.5 text-sm font-semibold text-ink-soft transition-colors peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink [&>svg]:hidden peer-checked:[&>svg]:block">
        <Check size={14} strokeWidth={3} aria-hidden />
        {label}
      </span>
    </label>
  );
}

export function PreferencesForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<PrefsState, FormData>(savePreferences, {});
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2">
        <span className="label">Target roles</span>
        <RolesEditor initial={profile?.target_roles ?? []} />
      </div>
      <label className="space-y-1.5">
        <span className="label">Seniority</span>
        <select name="seniority" className="input" defaultValue={profile?.seniority ?? ""}>
          <option value="">Not set</option>
          <option value="junior">Junior</option>
          <option value="mid">Mid</option>
          <option value="senior">Senior</option>
          <option value="lead">Lead / Manager</option>
        </select>
      </label>
      <label className="space-y-1.5">
        <span className="label">Home city</span>
        <input name="home_city" className="input" defaultValue={profile?.home_city ?? ""} placeholder="Tel Aviv" />
        {profile?.home_city && profile.home_lat == null ? (
          <span className="block text-xs text-ink-soft">We don&apos;t recognize this city yet. Try the nearest larger city.</span>
        ) : (
          <span className="block text-xs text-ink-soft">Used to sort jobs by distance. Never shown to anyone.</span>
        )}
      </label>
      <label className="space-y-1.5">
        <span className="label">Max distance (km)</span>
        <input name="max_distance_km" type="number" min={1} className="input" defaultValue={profile?.max_distance_km ?? ""} placeholder="30" />
      </label>
      <fieldset className="space-y-1.5">
        <legend className="label">Work mode</legend>
        <div className="flex flex-wrap gap-2 pt-1">
          {[["onsite", "Onsite"], ["hybrid", "Hybrid"], ["remote", "Remote"]].map(([v, l]) => (
            <Chip key={v} name="work_modes" value={v} label={l} checked={profile?.work_modes?.includes(v) ?? true} />
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-1.5">
        <legend className="label">Posting language</legend>
        <div className="flex flex-wrap gap-2 pt-1">
          {[["he", "Hebrew"], ["en", "English"]].map(([v, l]) => (
            <Chip key={v} name="job_languages" value={v} label={l} checked={profile?.job_languages?.includes(v) ?? true} />
          ))}
        </div>
      </fieldset>
      <div />
      <label className="space-y-1.5">
        <span className="label">Desired salary, from (₪ gross / month)</span>
        <input name="salary_min" type="number" min={0} className="input" defaultValue={profile?.salary_min ?? ""} />
      </label>
      <label className="space-y-1.5">
        <span className="label">Desired salary, to</span>
        <input name="salary_max" type="number" min={0} className="input" defaultValue={profile?.salary_max ?? ""} />
      </label>
      <label className="space-y-1.5 sm:col-span-2">
        <span className="label">Companies to hide</span>
        <input name="excluded_companies" className="input" defaultValue={profile?.excluded_companies?.join(", ")} placeholder="Your current employer, for example" />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn" disabled={pending}>
          {pending ? "Saving…" : "Save preferences"}
        </button>
        {state.saved && !pending && (
          <span className="inline-flex flex-wrap items-center gap-3 text-sm font-semibold">
            <span className="inline-flex items-center gap-1">
              <Check size={16} aria-hidden /> Saved
            </span>
            <Link href="/jobs" className="text-brand underline-offset-4 hover:underline">
              Go to Jobs and scan
            </Link>
          </span>
        )}
        {state.error && !pending && <span className="rounded-md bg-miss/50 px-3 py-1.5 text-sm">{state.error}</span>}
      </div>
    </form>
  );
}
