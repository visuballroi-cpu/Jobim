import Link from "next/link";
import { FileText, Palette, PenLine, Sparkles, Upload, Wand2 } from "lucide-react";
import { ImprovementList, type Item } from "./improvement-list";
import { EmptyState, PageHeader, ScoreRing } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { loadResume, pickId } from "@/lib/resume/store";
import { ResumeSettings, ResumeSwitcher } from "./resume-switcher";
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

export default async function ResumePage({ searchParams }: PageProps<"/resume">) {
  const supabase = await createClient();
  const [{ all, current }, { data: facts }, { data: profile }] = await Promise.all([
    loadResume(supabase, pickId((await searchParams).id)),
    supabase.from("facts").select("*").order("kind").order("label"),
    supabase.from("profiles").select("target_roles").maybeSingle(),
  ]);

  if (!current) {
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

  const critique = current.quality;
  const q = `?id=${current.id}`;
  const roleSuggestions: string[] = profile?.target_roles ?? [];
  const unconfirmed = (facts ?? []).filter((f) => !f.verified).length;
  const sevRank = { high: 0, medium: 1, low: 2 } as const;
  const items: Item[] = critique
    ? [
        ...critique.issues
          .map((i, n) => ({ i, n }))
          .sort((x, y) => sevRank[x.i.severity] - sevRank[y.i.severity])
          .map(({ i, n }) => ({
            id: `i${n}`,
            label: SEVERITY[i.severity]?.label ?? i.severity,
            labelCls: SEVERITY[i.severity]?.cls ?? "bg-wash",
            title: i.area,
            problem: i.problem,
            original: i.original ?? "",
            suggestion: i.rewrite ?? "",
            advice: i.suggestion,
          })),
        ...(critique.bullets ?? []).map((b, n) => ({
          id: `b${n}`,
          label: "Bullet",
          labelCls: "bg-close",
          title: b.role,
          problem: b.why,
          original: b.original,
          suggestion: b.improved,
        })),
      ]
    : [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="My resume"
        description="Keep a version for each kind of role you're after. Pick one to review it, edit it or download it."
        actions={
          <Link href="/resume/upload" className="btn-quiet">
            <Upload size={16} aria-hidden /> Upload a file
          </Link>
        }
      />

      <ResumeSwitcher
        resumes={all.map((r) => ({ id: r.id, name: r.name, targetRole: r.targetRole, primary: r.primary, score: r.quality?.score ?? null }))}
        currentId={current.id}
      />

      <section className="card space-y-4" aria-labelledby="current">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="current" className="text-xl font-bold">
              {current.name}
              {current.primary && <span className="ms-2 rounded bg-have px-2 py-0.5 align-middle text-xs font-semibold">Main</span>}
            </h2>
            <p className="text-sm text-ink-soft">
              {current.targetRole ? `Aimed at: ${current.targetRole}` : "General version, not aimed at a specific role"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/resume/tailor?from=${current.id}`} className="btn-quiet">
              <Wand2 size={16} aria-hidden /> Tailor to a role
            </Link>
            <Link href={`/resume/edit${q}`} className="btn-quiet">
              <PenLine size={16} aria-hidden /> Edit content
            </Link>
            <Link href={`/resume/design${q}`} className="btn">
              <Palette size={16} aria-hidden /> Design & download
            </Link>
          </div>
        </div>
        <ResumeSettings
          id={current.id}
          name={current.name}
          targetRole={current.targetRole}
          primary={current.primary}
          canDelete={all.length > 1}
          roleSuggestions={roleSuggestions}
        />
      </section>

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
          </>
        )}
      </section>

      )}

      {critique?.gaps && critique.gaps.length > 0 && (
        <section className="card space-y-4" aria-labelledby="gaps">
          <div>
            <h2 id="gaps" className="text-xl font-bold">
              Missing for {current.targetRole || "this role"}
            </h2>
            <p className="text-sm text-ink-soft">
              Jobim didn&apos;t add these to your resume, because they aren&apos;t in it. If one is true, add it in Edit content.
            </p>
          </div>
          <ul className="space-y-2">
            {critique.gaps.map((g) => (
              <li key={g.requirement} className="rounded-xl border border-line p-4 text-sm">
                <span className={`me-2 rounded px-2 py-0.5 text-xs font-semibold ${g.status === "missing" ? "bg-miss" : "bg-close"}`}>
                  {g.status === "missing" ? "Missing" : "Partly there"}
                </span>
                <b>{g.requirement}</b>
                <p className="mt-1 text-ink-soft">{g.advice}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card space-y-4" aria-labelledby="improve">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="improve" className="text-xl font-bold">
              What to improve
            </h2>
            <p className="text-sm text-ink-soft">
              Each item has a suggested fix you can edit and apply. To change it your way, write what you want under it and rewrite.
            </p>
          </div>
          <Link href={`/resume/review${q}`} className="btn-quiet">
            <Sparkles size={16} aria-hidden /> Get a fresh review
          </Link>
        </div>
        {critique ? (
          <ImprovementList items={items} resumeId={current.id} resumeName={current.name} />
        ) : (
          <p className="text-sm text-ink-soft">Get a review to see what to improve.</p>
        )}
      </section>

      <section className="card space-y-4" aria-labelledby="facts">
        <div>
          <h2 id="facts" className="text-xl font-bold">
            Your facts
          </h2>
          <p className="text-sm text-ink-soft">Shared by all your resume versions.</p>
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
