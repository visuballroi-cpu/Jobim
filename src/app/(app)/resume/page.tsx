import Link from "next/link";
import { FileText, Palette, PenLine, Sparkles, Upload } from "lucide-react";
import { BulletSuggestion } from "./bullet-suggestion";
import { EmptyState, PageHeader, ScoreRing } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import type { Critique } from "@/lib/resume/schema";
import { addFact, saveFacts } from "./actions";
import { SubmitButton } from "@/components/submit-button";

// Per-user page: always rendered on request.
export const instant = false;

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
const SEVERITY: Record<string, { cls: string; label: string }> = {
  high: { cls: "bg-miss", label: "Important" },
  medium: { cls: "bg-close", label: "Worth fixing" },
  low: { cls: "bg-wash", label: "Minor" },
};

export default async function ResumePage() {
  const supabase = await createClient();
  const [{ data: master }, { data: facts }] = await Promise.all([
    supabase.from("resumes").select("data, quality, created_at").eq("kind", "master").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("facts").select("*").order("kind").order("label"),
  ]);

  if (!master) {
    return (
      <div className="space-y-6">
        <PageHeader title="My resume" />
        <EmptyState
          icon={<FileText size={22} aria-hidden />}
          title="You haven't added a resume yet"
          body="Fill in your details and Jobim lays them out in the design you choose, or upload an existing resume to get a review and a list of your skills to confirm."
          actions={
            <>
              <Link href="/resume/edit" className="btn">
                <PenLine size={16} aria-hidden /> Build my resume
              </Link>
              <Link href="/resume/upload" className="btn-quiet">
                <Upload size={16} aria-hidden /> Upload a file
              </Link>
            </>
          }
        />
      </div>
    );
  }

  const critique = master.quality as Critique | null;
  const unconfirmed = (facts ?? []).filter((f) => !f.verified).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="My resume"
        description="A review of your resume, and the facts Jobim uses to match you."
        actions={
          <>
            <Link href="/resume/upload" className="btn-quiet">
              <Upload size={16} aria-hidden /> Upload a file
            </Link>
            <Link href="/resume/edit" className="btn-quiet">
              <PenLine size={16} aria-hidden /> Edit content
            </Link>
            <Link href="/resume/design" className="btn">
              <Palette size={16} aria-hidden /> Design & download
            </Link>
          </>
        }
      />

      {critique && (
      <section className="card space-y-5" aria-labelledby="review">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="review" className="text-xl font-bold">
              Resume review
            </h2>
            <p className="text-sm text-ink-soft">Suggestions use only what&apos;s already in your resume.</p>
          </div>
          {critique && <ScoreRing score={critique.score} size={72} />}
        </div>
        {critique && (
          <>
            {critique.strengths.length > 0 && (
              <div>
                <h3 className="font-semibold">What works</h3>
                <ul className="mt-1 list-disc space-y-1 ps-5 text-sm">
                  {critique.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {critique.issues.length > 0 && (
              <div>
                <h3 className="font-semibold">What to improve</h3>
                <ul className="mt-2 space-y-2">
                  {critique.issues.map((i, n) => (
                    <li key={n} className="rounded-lg border border-line p-3 text-sm">
                      <span className={`me-2 rounded px-2 py-0.5 text-xs font-semibold ${SEVERITY[i.severity]?.cls}`}>
                        {SEVERITY[i.severity]?.label ?? i.severity}
                      </span>
                      <b>{i.area}:</b> {i.problem}
                      <p className="mt-1 text-ink-soft">Fix: {i.suggestion}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      )}

      <section className="card space-y-4" aria-labelledby="bullets">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="bullets" className="text-xl font-bold">
              Stronger bullets
            </h2>
            <p className="text-sm text-ink-soft">
              A suggested rewrite for each experience bullet that could be stronger. Edit it if you like, then apply it to your resume.
            </p>
          </div>
          <Link href="/resume/review" className="btn-quiet">
            <Sparkles size={16} aria-hidden /> Get a fresh review
          </Link>
        </div>
        {critique?.bullets?.length ? (
          <ul className="space-y-3">
            {critique.bullets.map((b) => (
              <BulletSuggestion key={b.original} s={b} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">
            {critique ? "No bullet suggestions right now. Get a fresh review after you edit your resume." : "Get a review to see suggestions for each bullet."}
          </p>
        )}
      </section>

      <section className="card space-y-4" aria-labelledby="facts">
        <div>
          <h2 id="facts" className="text-xl font-bold">
            Your facts
          </h2>
          <p className="text-sm text-ink-soft">
            Tick only what&apos;s true and set your real level. Matching and tailoring use confirmed facts only, and never
            raise a level or add years.
            {unconfirmed > 0 && ` ${unconfirmed} still to confirm.`}
          </p>
        </div>
        <form action={saveFacts} className="space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-ink-soft">
                <tr>
                  <th className="p-2 font-semibold">True</th>
                  <th className="p-2 font-semibold">Type</th>
                  <th className="p-2 font-semibold">Fact</th>
                  <th className="p-2 font-semibold">Your level</th>
                  <th className="p-2 font-semibold">Where it&apos;s from</th>
                  <th className="p-2 font-semibold">Remove</th>
                </tr>
              </thead>
              <tbody>
                {(facts ?? []).map((f) => (
                  <tr key={f.id} className="border-t border-line">
                    <td className="p-2">
                      <input type="hidden" name="id" value={f.id} />
                      <input type="checkbox" name={`verified:${f.id}`} defaultChecked={f.verified} aria-label={`${f.label} is true`} />
                    </td>
                    <td className="p-2 text-ink-soft">{KIND_LABEL[f.kind] ?? f.kind}</td>
                    <td className="p-2 font-medium">
                      {f.label}
                      {f.years ? <span className="text-ink-soft">, {f.years} yrs</span> : null}
                    </td>
                    <td className="p-2">
                      {["skill", "tool", "language"].includes(f.kind) && (
                        <select name={`level:${f.id}`} defaultValue={f.level ?? ""} className="input py-1" aria-label={`Level in ${f.label}`}>
                          <option value="">Not set</option>
                          <option value="familiar">Familiar</option>
                          <option value="working">Working knowledge</option>
                          <option value="expert">Expert</option>
                        </select>
                      )}
                    </td>
                    <td className="p-2 text-xs text-ink-soft">{f.details?.evidence ?? (f.source === "user" ? "Added by you" : "")}</td>
                    <td className="p-2">
                      <input type="checkbox" name={`delete:${f.id}`} aria-label={`Remove ${f.label}`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SubmitButton pendingText="Saving…">Save changes</SubmitButton>
        </form>

        <form action={addFact} className="flex flex-wrap items-end gap-2 border-t border-line pt-4">
          <p className="w-full font-semibold">Add something your resume is missing</p>
          <select name="kind" className="input w-auto" aria-label="Type">
            {Object.entries(KIND_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input name="label" required placeholder="e.g. Docker" className="input w-48" aria-label="Fact" />
          <select name="level" className="input w-auto" aria-label="Level">
            <option value="">Level (optional)</option>
            <option value="familiar">Familiar</option>
            <option value="working">Working knowledge</option>
            <option value="expert">Expert</option>
          </select>
          <SubmitButton className="btn-quiet" pendingText="Adding…">Add fact</SubmitButton>
        </form>
      </section>
    </div>
  );
}
