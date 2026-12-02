"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { getInsight, type InsightKind, type InsightState } from "./insight-actions";

const ils = (n: number) => `₪${n.toLocaleString("en-US")}`;

function useInsight(appId: string, kind: InsightKind, auto: boolean) {
  const [state, setState] = useState<InsightState>({});
  const [pending, start] = useTransition();
  const ran = useRef(false);
  const load = (regenerate = false) => start(async () => setState(await getInsight(appId, kind, regenerate)));
  useEffect(() => {
    if (!auto || ran.current) return;
    ran.current = true;
    load();
  });
  return { state, pending, load };
}

function Shell({ title, subtitle, pending, hasData, onGenerate, onRegenerate, error, waitText, children }: {
  title: string;
  subtitle: string;
  pending: boolean;
  hasData: boolean;
  onGenerate: () => void;
  onRegenerate: () => void;
  error?: string;
  waitText: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="text-sm text-ink-soft">{subtitle}</p>
        </div>
        {hasData && !pending && (
          <button type="button" className="btn-quiet py-1.5" onClick={onRegenerate}>
            <RefreshCw size={14} aria-hidden /> Make a new one
          </button>
        )}
      </div>
      {pending && (
        <p className="inline-flex items-center gap-2 text-sm text-ink-soft">
          <Loader2 size={16} className="animate-spin" aria-hidden /> {waitText}
        </p>
      )}
      {error && !pending && <p className="rounded-md bg-miss/50 px-3 py-2 text-sm">{error}</p>}
      {!hasData && !pending && (
        <button type="button" className="btn" onClick={onGenerate}>
          {title}
        </button>
      )}
      {hasData && !pending && children}
    </section>
  );
}

export function SalaryCard({ appId, auto }: { appId: string; auto: boolean }) {
  const { state, pending, load } = useInsight(appId, "salary", auto);
  const s = state.salary;
  return (
    <Shell
      title="Salary range"
      subtitle="The middle of the market for this role in Israel: most people in it earn within this range. Based on the ad, the level, the company type, the location, and salaries published in similar ads when there are any."
      pending={pending}
      hasData={!!s}
      onGenerate={() => load()}
      onRegenerate={() => load(true)}
      error={state.error}
      waitText="Estimating the range…"
    >
      {s && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <p className="text-3xl font-bold tracking-tight">
              {ils(s.low)} – {ils(s.high)}
            </p>
            <p className="pb-1 text-sm text-ink-soft">gross / month · most likely around {ils(s.typical)}</p>
          </div>
          {s.market ? (
            <p className="rounded-xl bg-have/40 px-4 py-3 text-sm">
              From {s.market.n} similar ads that published a salary: {ils(s.market.p25)} – {ils(s.market.p75)}, median {ils(s.market.median)}.
            </p>
          ) : s.market === undefined ? (
            <p className="rounded-xl bg-close/50 px-4 py-3 text-sm">This range was made with the older, wider method. Click &quot;Make a new one&quot; for a tighter estimate.</p>
          ) : (
            <p className="rounded-xl bg-wash px-4 py-3 text-sm text-ink-soft">
              None of the ads Jobim has collected for similar roles published a salary yet, so this range is the AI&apos;s estimate alone. It gets better as more ads come in.
            </p>
          )}
          <p className="flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-wash px-3 py-0.5">{s.companyType}</span>
            <span className="rounded-full bg-wash px-3 py-0.5">{s.seniority}</span>
            <span className={`rounded-full px-3 py-0.5 ${s.confidence === "high" ? "bg-have" : s.confidence === "medium" ? "bg-close" : "bg-miss"}`}>{s.confidence} confidence</span>
          </p>
          <div>
            <p className="text-sm font-semibold">Why this range</p>
            <ul className="mt-1 list-disc space-y-1 ps-5 text-sm">
              {s.basis.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">When salary comes up</p>
            <ul className="mt-1 list-disc space-y-1 ps-5 text-sm">
              {s.negotiation.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Shell>
  );
}

const KIND_LABEL = { behavioral: "Behavioral", role: "About the role", technical: "Technical", company: "About you & the company" } as const;

export function PrepCard({ appId, auto }: { appId: string; auto: boolean }) {
  const { state, pending, load } = useInsight(appId, "interview", auto);
  const p = state.prep;
  return (
    <Shell
      title="Interview prep"
      subtitle="Built from this job's requirements and your real experience. Every suggested answer points to something already in your resume."
      pending={pending}
      hasData={!!p}
      onGenerate={() => load()}
      onRegenerate={() => load(true)}
      error={state.error}
      waitText="Preparing your interview plan… about half a minute"
    >
      {p && (
        <div className="space-y-6">
          <p className="rounded-xl bg-wash p-4 text-sm">{p.overview}</p>

          <div>
            <h3 className="font-bold">Likely questions</h3>
            <ol className="mt-2 space-y-2">
              {p.questions.map((q, i) => (
                <li key={i} className="rounded-xl border border-line p-4">
                  <p className="text-xs font-semibold text-brand">{KIND_LABEL[q.kind]}</p>
                  <p className="mt-0.5 font-medium">{q.question}</p>
                  <p className="mt-1 text-sm text-ink-soft">Why they ask: {q.why}</p>
                  <p className="mt-2 text-sm">{q.howToAnswer}</p>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <h3 className="font-bold">Stories to have ready</h3>
            <ul className="mt-2 space-y-2">
              {p.stories.map((s, i) => (
                <li key={i} className="rounded-xl border border-line p-4 text-sm">
                  <p className="font-semibold">{s.requirement}</p>
                  <p className="mt-1 whitespace-pre-line text-ink-soft">{s.story}</p>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-bold">Brush up before the interview</h3>
            <ul className="mt-2 space-y-2">
              {p.topics.map((t, i) => (
                <li key={i} className="text-sm">
                  <b>{t.topic}.</b> <span className="text-ink-soft">{t.why}</span> {t.howToPrep}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="font-bold">Questions to ask them</h3>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
                {p.questionsToAsk.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-bold">Avoid</h3>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
                {p.avoid.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
