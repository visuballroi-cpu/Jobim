import type { CSSProperties, ReactNode } from "react";
import { Globe, Mail, MapPin, Phone, type LucideProps } from "lucide-react";
import { formatRange, type ResumeDoc } from "@/lib/resume/doc";

/**
 * Resume templates. Each renders one A4-width page (794px at 96dpi) from the same ResumeDoc,
 * with the user's accent color. Layout ideas follow common open-source resume themes
 * (sidebar, banner, single-column ATS); the code is our own so it works directly with Jobim data.
 */

export type TemplateProps = { doc: ResumeDoc; color: string };
export type TemplateDef = { id: string; name: string; description: string; Component: (p: TemplateProps) => ReactNode };

export const PAGE_W = 794;
export const PAGE_H = 1123;

const SERIF = "var(--font-resume-serif), Georgia, serif";
const SANS = "var(--font-resume-sans), Arial, sans-serif";

const has = (s?: string) => !!s && s.trim().length > 0;
const tint = (hex: string, alpha: number) => `${hex}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;

/** LinkedIn mark (brand icons aren't in the icon set). */
function Linkedin({ size = 14, style }: LucideProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={style} aria-hidden>
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  );
}

function linkIcon(label: string, url: string) {
  const l = `${label} ${url}`.toLowerCase();
  if (l.includes("linkedin")) return Linkedin;
  return Globe;
}
const prettyUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

function Contacts({ doc, className = "", iconColor }: { doc: ResumeDoc; className?: string; iconColor?: string }) {
  const b = doc.basics;
  const items: { icon: (p: LucideProps) => ReactNode; text: string }[] = [];
  if (has(b.email)) items.push({ icon: Mail, text: b.email });
  if (has(b.phone)) items.push({ icon: Phone, text: b.phone });
  if (has(b.location)) items.push({ icon: MapPin, text: b.location });
  for (const l of b.links) if (has(l.url)) items.push({ icon: linkIcon(l.label, l.url), text: prettyUrl(l.url) });
  return (
    <ul className={className}>
      {items.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-2.5">
          <Icon size={14} strokeWidth={2.2} style={{ color: iconColor, flexShrink: 0 }} aria-hidden />
          <span className="break-all">{text}</span>
        </li>
      ))}
    </ul>
  );
}

function Bullets({ items, className = "" }: { items: string[]; className?: string }) {
  const list = items.filter(has);
  if (!list.length) return null;
  return (
    <ul className={`list-disc ps-[1.1em] ${className}`}>
      {list.map((b, i) => (
        <li key={i} className="ps-0.5">
          {b}
        </li>
      ))}
    </ul>
  );
}

function Experience({ doc, companyStyle, gap = "mb-3.5" }: { doc: ResumeDoc; companyStyle?: CSSProperties; gap?: string }) {
  return (
    <>
      {doc.work.map((w, i) => (
        <div key={i} className={gap} style={{ breakInside: "avoid-page" }}>
          <p>
            <b style={companyStyle}>{w.company}</b>
            {has(w.company) && has(w.position) ? ", " : ""}
            <i>{w.position}</i>
          </p>
          <p className="opacity-80">{formatRange(w.start, w.end, w.current)}</p>
          {has(w.description) && <p className="mt-0.5">{w.description}</p>}
          <Bullets items={w.bullets} className="mt-0.5" />
        </div>
      ))}
    </>
  );
}

function EntryList({ items }: { items: { a: string; b: string; range: string; notes: string }[] }) {
  return (
    <>
      {items.map((e, i) => (
        <div key={i} className="mb-3" style={{ breakInside: "avoid" }}>
          <p>
            <b>{e.a}</b>
            {has(e.a) && has(e.b) ? ", " : ""}
            <i>{e.b}</i>
          </p>
          {has(e.range) && <p className="opacity-80">{e.range}</p>}
          {has(e.notes) && <p>{e.notes}</p>}
        </div>
      ))}
    </>
  );
}

const education = (d: ResumeDoc) => d.education.map((e) => ({ a: e.degree, b: e.institution, range: formatRange(e.start, e.end, e.current), notes: e.notes }));
const military = (d: ResumeDoc) => d.military.map((m) => ({ a: m.role, b: m.unit, range: formatRange(m.start, m.end, m.current), notes: m.notes }));
const other = (d: ResumeDoc) => d.other.map((o) => ({ a: o.title, b: o.subtitle, range: formatRange(o.start, o.end, o.current), notes: o.notes }));

function Languages({ doc, inline = false }: { doc: ResumeDoc; inline?: boolean }) {
  if (inline) return <p>{doc.languages.map((l) => (has(l.level) ? `${l.name} (${l.level})` : l.name)).join(", ")}</p>;
  return (
    <>
      {doc.languages.map((l, i) => (
        <div key={i} className="mb-2">
          <p className="font-bold">{l.name}</p>
          {has(l.level) && <p>{l.level}</p>}
        </div>
      ))}
    </>
  );
}

/** Which optional sections have content. */
function present(doc: ResumeDoc) {
  return {
    summary: has(doc.summary),
    work: doc.work.length > 0,
    skills: doc.skills.length > 0,
    languages: doc.languages.length > 0,
    education: doc.education.length > 0,
    military: doc.military.length > 0,
    other: doc.other.length > 0,
  };
}

/* ---------------------------------------------------------------- Evergreen: dark sidebar, serif */
function EvergreenH({ children, light, color }: { children: ReactNode; light?: boolean; color: string }) {
  return (
    <h2 className="mb-2.5 border-b-2 pb-0.5 text-[17px] font-bold" style={{ borderColor: light ? "#fff" : color, color: light ? "#fff" : "#222" }}>
      {children}
    </h2>
  );
}

function Evergreen({ doc, color }: TemplateProps) {
  const p = present(doc);
  return (
    <div className="grid min-h-[296mm] grid-cols-[340px_1fr] text-[13px] leading-[1.45]" style={{ fontFamily: SERIF }}>
      <aside className="px-[40px] py-[56px] text-white" style={{ background: color, printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
        <h1 className="text-[28px] font-bold uppercase leading-tight tracking-wide">{doc.basics.name}</h1>
        {has(doc.basics.label) && <p className="mt-1 text-[21px] italic leading-snug">{doc.basics.label}</p>}
        <Contacts doc={doc} className="mt-5 space-y-1.5 text-[13px]" />
        {p.skills && (
          <section className="mt-6">
            <EvergreenH color={color} light>Expertise & Skills</EvergreenH>
            <ul className="space-y-1.5">
              {doc.skills.map((s) => (
                <li key={s} className="flex gap-2">
                  <span aria-hidden>•</span>
                  {s}
                </li>
              ))}
            </ul>
          </section>
        )}
        {p.languages && (
          <section className="mt-5">
            <EvergreenH color={color} light>Languages</EvergreenH>
            <Languages doc={doc} />
          </section>
        )}
        {p.education && (
          <section className="mt-5">
            <EvergreenH color={color} light>Education</EvergreenH>
            <EntryList items={education(doc)} />
          </section>
        )}
        {p.military && (
          <section className="mt-5">
            <EvergreenH color={color} light>Military Service</EvergreenH>
            <EntryList items={military(doc)} />
          </section>
        )}
      </aside>
      <main className="px-[40px] py-[72px] text-[#2a2a2a]">
        {p.summary && (
          <section className="mb-7">
            <EvergreenH color={color}>Summary</EvergreenH>
            <p>{doc.summary}</p>
          </section>
        )}
        {p.work && (
          <section className="mb-7">
            <EvergreenH color={color}>Professional Experience</EvergreenH>
            <Experience doc={doc} companyStyle={{ textTransform: "uppercase" }} />
          </section>
        )}
        {p.other && (
          <section>
            <EvergreenH color={color}>Courses & More</EvergreenH>
            <EntryList items={other(doc)} />
          </section>
        )}
      </main>
    </div>
  );
}

/* ---------------------------------------------------------------- Classic: single column, ATS-safe */
function ClassicH({ children, color }: { children: ReactNode; color: string }) {
  return (
    <h2 className="mb-2 mt-5 border-b pb-1 text-[13px] font-bold uppercase tracking-[0.12em]" style={{ borderColor: color, color }}>
      {children}
    </h2>
  );
}

function Classic({ doc, color }: TemplateProps) {
  const p = present(doc);
  const b = doc.basics;
  const contact = [b.email, b.phone, b.location, ...b.links.map((l) => prettyUrl(l.url))].filter(has);
  return (
    <div className="min-h-[296mm] px-[64px] py-[56px] text-[13px] leading-[1.45] text-[#222]" style={{ fontFamily: SERIF }}>
      <header className="text-center">
        <h1 className="text-[30px] font-bold">{b.name}</h1>
        {has(b.label) && <p className="text-[15px] italic">{b.label}</p>}
        <p className="mt-1.5 text-[12px]">{contact.join("  |  ")}</p>
      </header>
      {p.summary && (
        <>
          <ClassicH color={color}>Summary</ClassicH>
          <p>{doc.summary}</p>
        </>
      )}
      {p.work && (
        <>
          <ClassicH color={color}>Professional Experience</ClassicH>
          <Experience doc={doc} />
        </>
      )}
      {p.skills && (
        <>
          <ClassicH color={color}>Expertise & Skills</ClassicH>
          <p>{doc.skills.join(" · ")}</p>
        </>
      )}
      {p.education && (
        <>
          <ClassicH color={color}>Education</ClassicH>
          <EntryList items={education(doc)} />
        </>
      )}
      {p.military && (
        <>
          <ClassicH color={color}>Military Service</ClassicH>
          <EntryList items={military(doc)} />
        </>
      )}
      {p.languages && (
        <>
          <ClassicH color={color}>Languages</ClassicH>
          <Languages doc={doc} inline />
        </>
      )}
      {p.other && (
        <>
          <ClassicH color={color}>Courses & More</ClassicH>
          <EntryList items={other(doc)} />
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Modern: color banner + side column */
function ModernH({ children, color }: { children: ReactNode; color: string }) {
  return (
    <h2 className="mb-2.5 text-[14px] font-bold" style={{ color }}>
      {children}
    </h2>
  );
}

function Modern({ doc, color }: TemplateProps) {
  const p = present(doc);
  return (
    <div className="min-h-[296mm] text-[12.5px] leading-[1.5] text-[#1f2937]" style={{ fontFamily: SANS }}>
      <header className="px-[48px] pb-7 pt-10 text-white" style={{ background: color, printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
        <h1 className="text-[32px] font-extrabold leading-none tracking-tight">{doc.basics.name}</h1>
        {has(doc.basics.label) && <p className="mt-2 text-[16px] opacity-90">{doc.basics.label}</p>}
        <Contacts doc={doc} className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[12px]" />
      </header>
      <div className="grid grid-cols-[1fr_230px] gap-8 px-[48px] py-8">
        <main>
          {p.summary && (
            <section className="mb-6">
              <ModernH color={color}>Profile</ModernH>
              <p>{doc.summary}</p>
            </section>
          )}
          {p.work && (
            <section className="mb-6">
              <ModernH color={color}>Experience</ModernH>
              <Experience doc={doc} companyStyle={{ color }} />
            </section>
          )}
          {p.other && (
            <section>
              <ModernH color={color}>Courses & More</ModernH>
              <EntryList items={other(doc)} />
            </section>
          )}
        </main>
        <aside className="space-y-6">
          {p.skills && (
            <section>
              <ModernH color={color}>Skills</ModernH>
              <ul className="flex flex-wrap gap-1.5">
                {doc.skills.map((s) => (
                  <li key={s} className="rounded px-2 py-0.5 text-[11.5px] font-semibold" style={{ background: tint(color, 0.12), color, printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {p.education && (
            <section>
              <ModernH color={color}>Education</ModernH>
              <EntryList items={education(doc)} />
            </section>
          )}
          {p.military && (
            <section>
              <ModernH color={color}>Military Service</ModernH>
              <EntryList items={military(doc)} />
            </section>
          )}
          {p.languages && (
            <section>
              <ModernH color={color}>Languages</ModernH>
              <Languages doc={doc} />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Minimal: section labels in a left gutter */
function MinimalRow({ label, children, color }: { label: string; children: ReactNode; color: string }) {
  return (
    <section className="grid grid-cols-[150px_1fr] gap-6 border-t border-[#e5e7eb] py-4">
      <h2 className="text-[12px] font-bold" style={{ color }}>
        {label}
      </h2>
      <div>{children}</div>
    </section>
  );
}

function Minimal({ doc, color }: TemplateProps) {
  const p = present(doc);
  return (
    <div className="min-h-[296mm] px-[60px] py-[56px] text-[12.5px] leading-[1.55] text-[#27272a]" style={{ fontFamily: SANS }}>
      <header className="mb-6">
        <h1 className="text-[34px] font-light tracking-tight">{doc.basics.name}</h1>
        {has(doc.basics.label) && <p className="text-[15px]" style={{ color }}>{doc.basics.label}</p>}
        <Contacts doc={doc} className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[#52525b]" />
      </header>
      {p.summary && <MinimalRow color={color} label="About">{doc.summary}</MinimalRow>}
      {p.work && (
        <MinimalRow color={color} label="Experience">
          <Experience doc={doc} />
        </MinimalRow>
      )}
      {p.skills && <MinimalRow color={color} label="Skills">{doc.skills.join(", ")}</MinimalRow>}
      {p.education && (
        <MinimalRow color={color} label="Education">
          <EntryList items={education(doc)} />
        </MinimalRow>
      )}
      {p.military && (
        <MinimalRow color={color} label="Military Service">
          <EntryList items={military(doc)} />
        </MinimalRow>
      )}
      {p.languages && (
        <MinimalRow color={color} label="Languages">
          <Languages doc={doc} inline />
        </MinimalRow>
      )}
      {p.other && (
        <MinimalRow color={color} label="Courses & More">
          <EntryList items={other(doc)} />
        </MinimalRow>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Executive: serif, strong name rule */
function ExecutiveH({ children, color }: { children: ReactNode; color: string }) {
  return (
    <h2 className="mb-2 mt-6 text-[16px] font-bold" style={{ color }}>
      {children}
    </h2>
  );
}

function Executive({ doc, color }: TemplateProps) {
  const p = present(doc);
  return (
    <div className="min-h-[296mm] px-[70px] py-[60px] text-[13px] leading-[1.5] text-[#1c1c1c]" style={{ fontFamily: SERIF }}>
      <header className="border-b-[3px] pb-4" style={{ borderColor: color }}>
        <h1 className="text-[38px] font-bold leading-none">{doc.basics.name}</h1>
        {has(doc.basics.label) && <p className="mt-2 text-[17px] italic text-[#444]">{doc.basics.label}</p>}
        <Contacts doc={doc} className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[12px]" iconColor={color} />
      </header>
      {p.summary && (
        <>
          <ExecutiveH color={color}>Executive Summary</ExecutiveH>
          <p>{doc.summary}</p>
        </>
      )}
      {p.skills && (
        <>
          <ExecutiveH color={color}>Core Expertise</ExecutiveH>
          <ul className="grid grid-cols-3 gap-x-6 gap-y-1">
            {doc.skills.map((s) => (
              <li key={s} className="flex gap-2">
                <span style={{ color }}>▪</span>
                {s}
              </li>
            ))}
          </ul>
        </>
      )}
      {p.work && (
        <>
          <ExecutiveH color={color}>Professional Experience</ExecutiveH>
          <Experience doc={doc} companyStyle={{ color }} />
        </>
      )}
      <div className="grid grid-cols-2 gap-x-10">
        {p.education && (
          <div>
            <ExecutiveH color={color}>Education</ExecutiveH>
            <EntryList items={education(doc)} />
          </div>
        )}
        {p.military && (
          <div>
            <ExecutiveH color={color}>Military Service</ExecutiveH>
            <EntryList items={military(doc)} />
          </div>
        )}
        {p.languages && (
          <div>
            <ExecutiveH color={color}>Languages</ExecutiveH>
            <Languages doc={doc} inline />
          </div>
        )}
        {p.other && (
          <div>
            <ExecutiveH color={color}>Courses & More</ExecutiveH>
            <EntryList items={other(doc)} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Compact: dense, light side column on the right */
function CompactH({ children, color }: { children: ReactNode; color: string }) {
  return (
    <h2 className="mb-1.5 flex items-center gap-2 text-[12px] font-extrabold" style={{ color }}>
      <span className="h-[3px] w-4 rounded" style={{ background: color, printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }} aria-hidden />
      {children}
    </h2>
  );
}

function Compact({ doc, color }: TemplateProps) {
  const p = present(doc);
  return (
    <div className="grid min-h-[296mm] grid-cols-[1fr_250px] text-[11.5px] leading-[1.45] text-[#222]" style={{ fontFamily: SANS }}>
      <main className="px-[40px] py-[44px]">
        <h1 className="text-[28px] font-extrabold leading-none" style={{ color }}>
          {doc.basics.name}
        </h1>
        {has(doc.basics.label) && <p className="mt-1.5 text-[14px] font-semibold">{doc.basics.label}</p>}
        {p.summary && (
          <section className="mt-5">
            <CompactH color={color}>Summary</CompactH>
            <p>{doc.summary}</p>
          </section>
        )}
        {p.work && (
          <section className="mt-5">
            <CompactH color={color}>Experience</CompactH>
            <Experience doc={doc} gap="mb-3" />
          </section>
        )}
        {p.other && (
          <section className="mt-2">
            <CompactH color={color}>Courses & More</CompactH>
            <EntryList items={other(doc)} />
          </section>
        )}
      </main>
      <aside className="space-y-5 px-[24px] py-[44px]" style={{ background: tint(color, 0.07), printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
        <section>
          <CompactH color={color}>Contact</CompactH>
          <Contacts doc={doc} className="space-y-1.5" iconColor={color} />
        </section>
        {p.skills && (
          <section>
            <CompactH color={color}>Skills</CompactH>
            <ul className="space-y-0.5">
              {doc.skills.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        )}
        {p.education && (
          <section>
            <CompactH color={color}>Education</CompactH>
            <EntryList items={education(doc)} />
          </section>
        )}
        {p.military && (
          <section>
            <CompactH color={color}>Military Service</CompactH>
            <EntryList items={military(doc)} />
          </section>
        )}
        {p.languages && (
          <section>
            <CompactH color={color}>Languages</CompactH>
            <Languages doc={doc} />
          </section>
        )}
      </aside>
    </div>
  );
}

export const TEMPLATES: TemplateDef[] = [
  { id: "evergreen", name: "Evergreen", description: "Dark sidebar, serif type. Calm and confident.", Component: Evergreen },
  { id: "classic", name: "Classic", description: "One column, centered header. The safest for ATS.", Component: Classic },
  { id: "modern", name: "Modern", description: "Color banner, skills as tags.", Component: Modern },
  { id: "minimal", name: "Minimal", description: "Light type, labels in a left margin.", Component: Minimal },
  { id: "executive", name: "Executive", description: "Bold name rule, core expertise up front.", Component: Executive },
  { id: "compact", name: "Compact", description: "Dense layout that fits more on one page.", Component: Compact },
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];

/** Fixed A4 page at real size. Scale it with a wrapper for previews. */
export function ResumePage({ doc, template, color }: { doc: ResumeDoc; template: string; color: string }) {
  const T = templateById(template).Component;
  return (
    <div className="resume-page bg-white text-left" style={{ width: PAGE_W, minHeight: "296mm" }} dir="ltr">
      <T doc={doc} color={color} />
    </div>
  );
}
