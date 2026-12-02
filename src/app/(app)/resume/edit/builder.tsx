"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Briefcase, Check, GraduationCap, Languages, Medal, Plus, Sparkles, Trash2, User, Wrench, X } from "lucide-react";
import { LANGUAGE_LEVELS, type ResumeDoc } from "@/lib/resume/doc";
import { saveResumeDoc } from "./actions";

type Dated = { start: string; end: string; current: boolean };

function Section({ icon, title, hint, children }: { icon: ReactNode; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="card space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold">
          {icon}
          {title}
        </h2>
        {hint && <p className="mt-0.5 text-sm text-ink-soft">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

function Dates<T extends Dated>({ item, onChange, currentLabel = "I work here now" }: { item: T; onChange: (patch: Partial<Dated>) => void; currentLabel?: string }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <Field label="From (year)">
        <input className="input" inputMode="numeric" placeholder="2021" value={item.start} onChange={(e) => onChange({ start: e.target.value })} />
      </Field>
      <Field label="To (year)">
        <input
          className="input disabled:bg-wash disabled:text-ink-soft"
          inputMode="numeric"
          placeholder={item.current ? "Present" : "2024"}
          disabled={item.current}
          value={item.current ? "" : item.end}
          onChange={(e) => onChange({ end: e.target.value })}
        />
      </Field>
      <label className="col-span-2 flex items-center gap-2 pb-2.5 text-sm sm:col-span-1">
        <input type="checkbox" checked={item.current} onChange={(e) => onChange({ current: e.target.checked })} />
        {currentLabel}
      </label>
    </div>
  );
}

function ItemCard({ children, onRemove, onUp, onDown, title }: { children: ReactNode; onRemove: () => void; onUp?: () => void; onDown?: () => void; title: string }) {
  return (
    <div className="space-y-3 rounded-lg border border-line bg-wash/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate font-semibold">{title}</p>
        <div className="flex shrink-0 gap-1">
          {onUp && (
            <button type="button" onClick={onUp} aria-label="Move up" className="rounded p-1.5 text-ink-soft hover:bg-paper hover:text-ink">
              <ArrowUp size={16} />
            </button>
          )}
          {onDown && (
            <button type="button" onClick={onDown} aria-label="Move down" className="rounded p-1.5 text-ink-soft hover:bg-paper hover:text-ink">
              <ArrowDown size={16} />
            </button>
          )}
          <button type="button" onClick={onRemove} aria-label="Remove" className="rounded p-1.5 text-ink-soft hover:bg-paper hover:text-ink">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}

function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="btn-quiet w-full border-dashed">
      <Plus size={16} aria-hidden /> {children}
    </button>
  );
}

const move = <T,>(arr: T[], i: number, d: -1 | 1) => {
  const next = [...arr];
  const j = i + d;
  if (j < 0 || j >= next.length) return arr;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

export function ResumeBuilder({ initial, suggestions, id }: { initial: ResumeDoc; suggestions: string[]; id: string | null }) {
  const router = useRouter();
  const [doc, setDoc] = useState<ResumeDoc>(initial);
  const [skillDraft, setSkillDraft] = useState("");
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<{ ok?: boolean; error?: string }>({});
  const [pending, start] = useTransition();

  const update = (fn: (d: ResumeDoc) => ResumeDoc) => {
    setDoc((d) => fn(structuredClone(d)));
    setDirty(true);
    setStatus({});
  };

  function save(thenDesign: boolean) {
    start(async () => {
      const res = await saveResumeDoc(JSON.stringify(doc), id);
      setStatus(res);
      if (res.ok) {
        setDirty(false);
        if (thenDesign) router.push(`/resume/design?id=${res.id}`);
        else router.refresh();
      }
    });
  }

  function addSkill(raw: string) {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    update((d) => {
      for (const p of parts) if (!d.skills.some((s) => s.toLowerCase() === p.toLowerCase())) d.skills.push(p);
      return d;
    });
    setSkillDraft("");
  }

  const b = doc.basics;

  return (
    <div className="space-y-6 pb-28">
      <Section icon={<User size={20} aria-hidden />} title="Personal details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <input className="input" value={b.name} onChange={(e) => update((d) => ((d.basics.name = e.target.value), d))} placeholder="Niv Levy" />
          </Field>
          <Field label="Job title">
            <input className="input" value={b.label} onChange={(e) => update((d) => ((d.basics.label = e.target.value), d))} placeholder="Technical Support Lead" />
          </Field>
          <Field label="Email">
            <input className="input" type="email" value={b.email} onChange={(e) => update((d) => ((d.basics.email = e.target.value), d))} />
          </Field>
          <Field label="Phone">
            <input className="input" value={b.phone} onChange={(e) => update((d) => ((d.basics.phone = e.target.value), d))} placeholder="050-0000000" />
          </Field>
          <Field label="City (optional)">
            <input className="input" value={b.location} onChange={(e) => update((d) => ((d.basics.location = e.target.value), d))} placeholder="Tel Aviv" />
          </Field>
          <Field label="LinkedIn or website (optional)">
            <input
              className="input"
              value={b.links[0]?.url ?? ""}
              onChange={(e) =>
                update((d) => {
                  d.basics.links[0] = { label: "LinkedIn", url: e.target.value };
                  return d;
                })
              }
              placeholder="linkedin.com/in/your-name"
            />
          </Field>
        </div>
      </Section>

      <Section icon={<Sparkles size={20} aria-hidden />} title="Summary" hint="Two to four sentences: who you are, what you're strongest at, and what you're looking for.">
        <textarea className="input min-h-28" value={doc.summary} onChange={(e) => update((d) => ((d.summary = e.target.value), d))} />
        <p className="text-right text-xs text-ink-soft">{doc.summary.length} / 2000</p>
      </Section>

      <Section icon={<Briefcase size={20} aria-hidden />} title="Professional experience" hint="Most recent first. Write one achievement per line; numbers make them stronger.">
        {doc.work.map((w, i) => (
          <ItemCard
            key={i}
            title={[w.position, w.company].filter(Boolean).join(" at ") || `Role ${i + 1}`}
            onRemove={() => update((d) => ((d.work = d.work.filter((_, j) => j !== i)), d))}
            onUp={i > 0 ? () => update((d) => ((d.work = move(d.work, i, -1)), d)) : undefined}
            onDown={i < doc.work.length - 1 ? () => update((d) => ((d.work = move(d.work, i, 1)), d)) : undefined}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Job title">
                <input className="input" value={w.position} onChange={(e) => update((d) => ((d.work[i].position = e.target.value), d))} />
              </Field>
              <Field label="Company">
                <input className="input" value={w.company} onChange={(e) => update((d) => ((d.work[i].company = e.target.value), d))} />
              </Field>
            </div>
            <Dates item={w} onChange={(p) => update((d) => (Object.assign(d.work[i], p), d))} />
            <Field label="Role description (optional)">
              <textarea className="input min-h-16" value={w.description} onChange={(e) => update((d) => ((d.work[i].description = e.target.value), d))} />
            </Field>
            <Field label="What you did — one point per line">
              <textarea
                className="input min-h-36"
                value={w.bullets.join("\n")}
                onChange={(e) => update((d) => ((d.work[i].bullets = e.target.value.split("\n")), d))}
                placeholder={"Led a team of 4 support engineers\nCut average resolution time from 3 days to 1"}
              />
            </Field>
          </ItemCard>
        ))}
        <AddButton onClick={() => update((d) => (d.work.push({ company: "", position: "", start: "", end: "", current: d.work.length === 0, description: "", bullets: [] }), d))}>
          Add a role
        </AddButton>
      </Section>

      <Section icon={<Wrench size={20} aria-hidden />} title="Expertise & skills" hint="Type any skill and press Enter, or pick from the suggestions. Separate several with commas.">
        <div className="flex gap-2">
          <input
            className="input"
            list="skill-suggestions"
            value={skillDraft}
            onChange={(e) => setSkillDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSkill(skillDraft);
              }
            }}
            placeholder="e.g. SQL, Postman, Prompt Engineering"
            aria-label="Add a skill"
          />
          <datalist id="skill-suggestions">
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <button type="button" className="btn shrink-0" onClick={() => addSkill(skillDraft)}>
            <Plus size={16} aria-hidden /> Add
          </button>
        </div>
        {doc.skills.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {doc.skills.map((s) => (
              <li key={s} className="inline-flex items-center gap-1 rounded-full bg-have/60 py-1 pe-1.5 ps-3 text-sm font-semibold">
                {s}
                <button type="button" aria-label={`Remove ${s}`} onClick={() => update((d) => ((d.skills = d.skills.filter((x) => x !== s)), d))} className="rounded-full p-0.5 hover:bg-paper">
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">No skills yet.</p>
        )}
      </Section>

      <Section icon={<Languages size={20} aria-hidden />} title="Languages">
        {doc.languages.map((l, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <Field label="Language" className="min-w-40 flex-1">
              <input className="input" value={l.name} onChange={(e) => update((d) => ((d.languages[i].name = e.target.value), d))} placeholder="English" />
            </Field>
            <Field label="Level" className="min-w-40 flex-1">
              <select className="input" value={l.level} onChange={(e) => update((d) => ((d.languages[i].level = e.target.value), d))}>
                <option value="">Choose…</option>
                {LANGUAGE_LEVELS.map((lv) => (
                  <option key={lv}>{lv}</option>
                ))}
              </select>
            </Field>
            <button type="button" aria-label="Remove language" onClick={() => update((d) => ((d.languages = d.languages.filter((_, j) => j !== i)), d))} className="mb-1 rounded p-2 text-ink-soft hover:bg-wash">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <AddButton onClick={() => update((d) => (d.languages.push({ name: "", level: "" }), d))}>Add a language</AddButton>
      </Section>

      <Section icon={<GraduationCap size={20} aria-hidden />} title="Education" hint="Degrees, diplomas and courses.">
        {doc.education.map((e, i) => (
          <ItemCard key={i} title={e.degree || `Education ${i + 1}`} onRemove={() => update((d) => ((d.education = d.education.filter((_, j) => j !== i)), d))}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Degree or course">
                <input className="input" value={e.degree} onChange={(ev) => update((d) => ((d.education[i].degree = ev.target.value), d))} placeholder="B.A. Sport Technology Management" />
              </Field>
              <Field label="Institution">
                <input className="input" value={e.institution} onChange={(ev) => update((d) => ((d.education[i].institution = ev.target.value), d))} placeholder="Ruppin College" />
              </Field>
            </div>
            <Dates item={e} onChange={(p) => update((d) => (Object.assign(d.education[i], p), d))} currentLabel="Still studying" />
            <Field label="Notes (optional)">
              <input className="input" value={e.notes} onChange={(ev) => update((d) => ((d.education[i].notes = ev.target.value), d))} placeholder="Dean's List, graduated with honors" />
            </Field>
          </ItemCard>
        ))}
        <AddButton onClick={() => update((d) => (d.education.push({ degree: "", institution: "", start: "", end: "", current: false, notes: "" }), d))}>Add education</AddButton>
      </Section>

      <Section icon={<Medal size={20} aria-hidden />} title="Military service" hint="Optional. Role, unit and what you did.">
        {doc.military.map((m, i) => (
          <ItemCard key={i} title={m.role || "Military service"} onRemove={() => update((d) => ((d.military = d.military.filter((_, j) => j !== i)), d))}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Role">
                <input className="input" value={m.role} onChange={(ev) => update((d) => ((d.military[i].role = ev.target.value), d))} placeholder="Combat Soldier" />
              </Field>
              <Field label="Unit">
                <input className="input" value={m.unit} onChange={(ev) => update((d) => ((d.military[i].unit = ev.target.value), d))} placeholder="Home Front Command" />
              </Field>
            </div>
            <Dates item={m} onChange={(p) => update((d) => (Object.assign(d.military[i], p), d))} currentLabel="Serving now" />
            <Field label="Notes (optional)">
              <input className="input" value={m.notes} onChange={(ev) => update((d) => ((d.military[i].notes = ev.target.value), d))} placeholder="Search and Rescue" />
            </Field>
          </ItemCard>
        ))}
        {doc.military.length === 0 && (
          <AddButton onClick={() => update((d) => (d.military.push({ role: "", unit: "", start: "", end: "", current: false, notes: "" }), d))}>Add military service</AddButton>
        )}
      </Section>

      <Section icon={<Plus size={20} aria-hidden />} title="Other" hint="Courses, certifications, volunteering, projects. Anything else worth showing.">
        {doc.other.map((o, i) => (
          <ItemCard key={i} title={o.title || `Item ${i + 1}`} onRemove={() => update((d) => ((d.other = d.other.filter((_, j) => j !== i)), d))}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Title">
                <input className="input" value={o.title} onChange={(ev) => update((d) => ((d.other[i].title = ev.target.value), d))} placeholder="Cyber Security Course" />
              </Field>
              <Field label="Organization (optional)">
                <input className="input" value={o.subtitle} onChange={(ev) => update((d) => ((d.other[i].subtitle = ev.target.value), d))} placeholder="Kernelios" />
              </Field>
            </div>
            <Dates item={o} onChange={(p) => update((d) => (Object.assign(d.other[i], p), d))} currentLabel="Ongoing" />
            <Field label="Notes (optional)">
              <input className="input" value={o.notes} onChange={(ev) => update((d) => ((d.other[i].notes = ev.target.value), d))} />
            </Field>
          </ItemCard>
        ))}
        <AddButton onClick={() => update((d) => (d.other.push({ title: "", subtitle: "", start: "", end: "", current: false, notes: "" }), d))}>Add an item</AddButton>
      </Section>

      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line bg-paper/95 backdrop-blur md:bottom-0 md:left-64">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-8">
          <p className="me-auto text-sm text-ink-soft" role="status">
            {status.error ? (
              <span className="text-ink">{status.error}</span>
            ) : pending ? (
              "Saving…"
            ) : status.ok && !dirty ? (
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Check size={16} aria-hidden /> Saved
              </span>
            ) : dirty ? (
              "Unsaved changes"
            ) : (
              "All changes saved"
            )}
          </p>
          <Link href="/resume" className="btn-quiet">
            Cancel
          </Link>
          <button type="button" className="btn-quiet" disabled={pending} onClick={() => save(false)}>
            Save
          </button>
          <button type="button" className="btn" disabled={pending} onClick={() => save(true)}>
            Save and choose a design
          </button>
        </div>
      </div>
    </div>
  );
}
