import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Per-user page: always rendered on request.
export const instant = false;
import type { Critique } from "@/lib/resume/schema";
import { addFact, saveFacts, savePreferences } from "./actions";

const KIND_LABEL: Record<string, string> = {
  skill: "כישור",
  tool: "כלי",
  experience: "ניסיון",
  education: "השכלה",
  certification: "הסמכה",
  language: "שפה",
  achievement: "הישג",
  project: "פרויקט",
};
const SEVERITY: Record<string, string> = { high: "bg-red-100 text-red-800", medium: "bg-amber-100 text-amber-800", low: "bg-slate-100 text-slate-700" };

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
    <div className="space-y-8">
      {/* ---- Critique ---- */}
      <section className="card space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold">ביקורת קו״ח</h2>
          <span className="text-3xl font-bold text-blue-700">{critique?.score ?? "—"}/100</span>
        </div>
        {critique && (
          <>
            <ul className="ltr list-disc ps-5 text-sm text-emerald-800">
              {critique.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <ul className="space-y-2">
              {critique.issues.map((i, n) => (
                <li key={n} className="ltr rounded-lg border p-3 text-sm">
                  <span className={`me-2 rounded px-2 py-0.5 text-xs ${SEVERITY[i.severity]}`}>{i.severity}</span>
                  <b>{i.area}:</b> {i.problem}
                  <div className="mt-1 text-slate-600">→ {i.suggestion}</div>
                </li>
              ))}
            </ul>
          </>
        )}
        <Link href="/onboarding" className="text-sm text-blue-700 underline">העלאת גרסה חדשה</Link>
      </section>

      {/* ---- Facts vault ---- */}
      <section className="card space-y-4">
        <div>
          <h2 className="text-lg font-bold">מאגר העובדות שלך</h2>
          <p className="text-sm text-slate-600">
            סמן רק מה שנכון. התאמת קו״ח למשרות תשתמש אך ורק בעובדות מאושרות, ולא תעלה רמה או שנות ניסיון.
          </p>
        </div>
        <form action={saveFacts} className="space-y-2">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-slate-500">
                <tr className="text-start">
                  <th className="p-2 text-start">מאושר</th>
                  <th className="p-2 text-start">סוג</th>
                  <th className="p-2 text-start">עובדה</th>
                  <th className="p-2 text-start">רמה</th>
                  <th className="p-2 text-start">מקור בקו״ח</th>
                  <th className="p-2 text-start">מחק</th>
                </tr>
              </thead>
              <tbody>
                {(facts ?? []).map((f) => (
                  <tr key={f.id} className="border-t">
                    <td className="p-2">
                      <input type="hidden" name="id" value={f.id} />
                      <input type="checkbox" name={`verified:${f.id}`} defaultChecked={f.verified} />
                    </td>
                    <td className="p-2 text-slate-500">{KIND_LABEL[f.kind] ?? f.kind}</td>
                    <td className="p-2 ltr font-medium">
                      {f.label}
                      {f.years ? <span className="text-slate-500"> · {f.years}y</span> : null}
                    </td>
                    <td className="p-2">
                      {["skill", "tool", "language"].includes(f.kind) && (
                        <select name={`level:${f.id}`} defaultValue={f.level ?? ""} className="input py-1">
                          <option value="">לא צוין</option>
                          <option value="familiar">היכרות</option>
                          <option value="working">עבודה שוטפת</option>
                          <option value="expert">מומחיות</option>
                        </select>
                      )}
                    </td>
                    <td className="p-2 ltr text-xs text-slate-500">{f.details?.evidence ?? (f.source === "user" ? "added by you" : "")}</td>
                    <td className="p-2">
                      <input type="checkbox" name={`delete:${f.id}`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn">שמור</button>
        </form>

        <form action={addFact} className="flex flex-wrap gap-2 border-t pt-4">
          <select name="kind" className="input w-auto">
            {Object.entries(KIND_LABEL).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <input name="label" required dir="ltr" placeholder="e.g. Docker" className="input w-48" />
          <select name="level" className="input w-auto">
            <option value="">רמה (לא חובה)</option>
            <option value="familiar">היכרות</option>
            <option value="working">עבודה שוטפת</option>
            <option value="expert">מומחיות</option>
          </select>
          <button className="btn">הוסף עובדה</button>
        </form>
      </section>

      {/* ---- Search preferences ---- */}
      <section className="card space-y-4">
        <h2 className="text-lg font-bold">יעדי חיפוש</h2>
        <form action={savePreferences} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm sm:col-span-2">
            <span>תפקידי יעד (מופרדים בפסיק)</span>
            <input name="target_roles" dir="ltr" className="input" defaultValue={profile?.target_roles?.join(", ")} placeholder="Backend Developer, DevOps Engineer" />
          </label>
          <label className="space-y-1 text-sm">
            <span>בכירות</span>
            <select name="seniority" className="input" defaultValue={profile?.seniority ?? ""}>
              <option value="">לא צוין</option>
              <option value="junior">ג׳וניור</option>
              <option value="mid">מיד</option>
              <option value="senior">סניור</option>
              <option value="lead">ליד / ניהול</option>
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span>עיר מגורים (למיון לפי מרחק)</span>
            <input name="home_city" className="input" defaultValue={profile?.home_city ?? ""} placeholder="תל אביב" />
          </label>
          <label className="space-y-1 text-sm">
            <span>מרחק מקסימלי (ק״מ)</span>
            <input name="max_distance_km" type="number" className="input" defaultValue={profile?.max_distance_km ?? ""} />
          </label>
          <fieldset className="space-y-1 text-sm">
            <legend>מסגרת עבודה</legend>
            {[["onsite", "משרד"], ["hybrid", "היברידי"], ["remote", "מרחוק"]].map(([v, l]) => (
              <label key={v} className="me-4 inline-flex items-center gap-1">
                <input type="checkbox" name="work_modes" value={v} defaultChecked={profile?.work_modes?.includes(v) ?? true} /> {l}
              </label>
            ))}
          </fieldset>
          <fieldset className="space-y-1 text-sm">
            <legend>שפת משרות</legend>
            {[["he", "עברית"], ["en", "אנגלית"]].map(([v, l]) => (
              <label key={v} className="me-4 inline-flex items-center gap-1">
                <input type="checkbox" name="job_languages" value={v} defaultChecked={profile?.job_languages?.includes(v) ?? true} /> {l}
              </label>
            ))}
          </fieldset>
          <label className="space-y-1 text-sm">
            <span>שכר מבוקש — מינימום (₪ ברוטו לחודש)</span>
            <input name="salary_min" type="number" className="input" defaultValue={profile?.salary_min ?? ""} />
          </label>
          <label className="space-y-1 text-sm">
            <span>שכר מבוקש — מקסימום</span>
            <input name="salary_max" type="number" className="input" defaultValue={profile?.salary_max ?? ""} />
          </label>
          <label className="space-y-1 text-sm sm:col-span-2">
            <span>חברות להחרגה (מופרדות בפסיק)</span>
            <input name="excluded_companies" className="input" defaultValue={profile?.excluded_companies?.join(", ")} />
          </label>
          <div className="sm:col-span-2">
            <button className="btn">שמור יעדים</button>
          </div>
        </form>
      </section>
    </div>
  );
}
