import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Per-user page: always rendered on request.
export const instant = false;
import type { Critique } from "@/lib/resume/schema";
import { addFact, saveFacts, savePreferences } from "./actions";

const KIND_LABEL: Record<string, string> = {
  skill: "Skill",
  tool: "Tool",
  experience: "Experience",
  education: "Education",
  certification: "Certification",
  language: "Language",
  achievement: "Achievement",
  project: "Project",
};
const SEVERITY: Record<string, string> = { high: "bg-miss", medium: "bg-close", low: "bg-wash" };

export default async function ProfilePage() {
  const supabase = await createClient();
  const [{ data: master }, { data: facts }, { data: profile }] = await Promise.all([
    supabase.from("resumes").select("data, quality").eq("kind", "master").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("facts").select("*").order("kind").order("label"),
    supabase.from("profiles").select("*").maybeSingle(),
  ]);
  if (!master) redirect("/onboarding");

  const critique = master.quality as Critique | null;

  return (
    <main className="w-full flex-1 bg-wash">
    <div className="mx-auto max-w-6xl space-y-8 px-5 py-10">
      {/* ---- Critique ---- */}
      <section className="card space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold">Resume review</h2>
          <span className="font-display text-4xl font-bold">{critique?.score ?? "—"}/100</span>
        </div>
        {critique && (
          <>
            <ul className="ltr list-disc ps-5 text-sm text-ink">
              {critique.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <ul className="space-y-2">
              {critique.issues.map((i, n) => (
                <li key={n} className="ltr rounded-lg border p-3 text-sm">
                  <span className={`me-2 rounded px-2 py-0.5 text-xs ${SEVERITY[i.severity]}`}>{i.severity}</span>
                  <b>{i.area}:</b> {i.problem}
                  <div className="mt-1 text-ink-soft">→ {i.suggestion}</div>
                </li>
              ))}
            </ul>
          </>
        )}
        <Link href="/onboarding" className="text-sm text-ink underline">Upload a new version</Link>
      </section>

      {/* ---- Facts vault ---- */}
      <section className="card space-y-4">
        <div>
          <h2 className="text-lg font-bold">Your facts vault</h2>
          <p className="text-sm text-ink-soft">
            Check only what is true. Resume tailoring uses confirmed facts only, and never raises a level or adds years.
          </p>
        </div>
        <form action={saveFacts} className="space-y-2">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-ink-soft">
                <tr className="text-start">
                  <th className="p-2 text-start">Confirmed</th>
                  <th className="p-2 text-start">Type</th>
                  <th className="p-2 text-start">Fact</th>
                  <th className="p-2 text-start">Level</th>
                  <th className="p-2 text-start">Source in resume</th>
                  <th className="p-2 text-start">Delete</th>
                </tr>
              </thead>
              <tbody>
                {(facts ?? []).map((f) => (
                  <tr key={f.id} className="border-t">
                    <td className="p-2">
                      <input type="hidden" name="id" value={f.id} />
                      <input type="checkbox" name={`verified:${f.id}`} defaultChecked={f.verified} />
                    </td>
                    <td className="p-2 text-ink-soft">{KIND_LABEL[f.kind] ?? f.kind}</td>
                    <td className="p-2 ltr font-medium">
                      {f.label}
                      {f.years ? <span className="text-ink-soft"> · {f.years}y</span> : null}
                    </td>
                    <td className="p-2">
                      {["skill", "tool", "language"].includes(f.kind) && (
                        <select name={`level:${f.id}`} defaultValue={f.level ?? ""} className="input py-1">
                          <option value="">Not stated</option>
                          <option value="familiar">Familiar</option>
                          <option value="working">Working knowledge</option>
                          <option value="expert">Expert</option>
                        </select>
                      )}
                    </td>
                    <td className="p-2 ltr text-xs text-ink-soft">{f.details?.evidence ?? (f.source === "user" ? "added by you" : "")}</td>
                    <td className="p-2">
                      <input type="checkbox" name={`delete:${f.id}`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn">Save</button>
        </form>

        <form action={addFact} className="flex flex-wrap gap-2 border-t pt-4">
          <select name="kind" className="input w-auto">
            {Object.entries(KIND_LABEL).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <input name="label" required placeholder="e.g. Docker" className="input w-48" />
          <select name="level" className="input w-auto">
            <option value="">Level (optional)</option>
            <option value="familiar">Familiar</option>
            <option value="working">Working knowledge</option>
            <option value="expert">Expert</option>
          </select>
          <button className="btn">Add fact</button>
        </form>
      </section>

      {/* ---- Search preferences ---- */}
      <section className="card space-y-4">
        <h2 className="text-lg font-bold">Search preferences</h2>
        <form action={savePreferences} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm sm:col-span-2">
            <span>Target roles (comma-separated)</span>
            <input name="target_roles" className="input" defaultValue={profile?.target_roles?.join(", ")} placeholder="Backend Developer, DevOps Engineer" />
          </label>
          <label className="space-y-1 text-sm">
            <span>Seniority</span>
            <select name="seniority" className="input" defaultValue={profile?.seniority ?? ""}>
              <option value="">Not stated</option>
              <option value="junior">Junior</option>
              <option value="mid">Mid</option>
              <option value="senior">Senior</option>
              <option value="lead">Lead / Manager</option>
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span>Home city (for distance sorting)</span>
            <input name="home_city" className="input" defaultValue={profile?.home_city ?? ""} placeholder="Tel Aviv" />
            {profile?.home_city && profile.home_lat == null && (
              <span className="block text-xs text-ink-soft">We don&apos;t recognize this city yet. Try the nearest larger city.</span>
            )}
          </label>
          <label className="space-y-1 text-sm">
            <span>Max distance (km)</span>
            <input name="max_distance_km" type="number" className="input" defaultValue={profile?.max_distance_km ?? ""} />
          </label>
          <fieldset className="space-y-1 text-sm">
            <legend>Work mode</legend>
            {[["onsite", "Onsite"], ["hybrid", "Hybrid"], ["remote", "Remote"]].map(([v, l]) => (
              <label key={v} className="me-4 inline-flex items-center gap-1">
                <input type="checkbox" name="work_modes" value={v} defaultChecked={profile?.work_modes?.includes(v) ?? true} /> {l}
              </label>
            ))}
          </fieldset>
          <fieldset className="space-y-1 text-sm">
            <legend>Job language</legend>
            {[["he", "Hebrew"], ["en", "English"]].map(([v, l]) => (
              <label key={v} className="me-4 inline-flex items-center gap-1">
                <input type="checkbox" name="job_languages" value={v} defaultChecked={profile?.job_languages?.includes(v) ?? true} /> {l}
              </label>
            ))}
          </fieldset>
          <label className="space-y-1 text-sm">
            <span>Desired salary — min (₪ gross / month)</span>
            <input name="salary_min" type="number" className="input" defaultValue={profile?.salary_min ?? ""} />
          </label>
          <label className="space-y-1 text-sm">
            <span>Desired salary — max</span>
            <input name="salary_max" type="number" className="input" defaultValue={profile?.salary_max ?? ""} />
          </label>
          <label className="space-y-1 text-sm sm:col-span-2">
            <span>Companies to exclude (comma-separated)</span>
            <input name="excluded_companies" className="input" defaultValue={profile?.excluded_companies?.join(", ")} />
          </label>
          <div className="sm:col-span-2">
            <button className="btn">Save preferences</button>
          </div>
        </form>
      </section>
    </div>
    </main>
  );
}
