import { z } from "zod/v4";

/**
 * The resume as the user edits it in the builder ("jobim-v1").
 * Everything here is written or confirmed by the user — templates only lay it out.
 */
const Dated = {
  start: z.string().max(20).default(""), // "2020" or "2020-09"
  end: z.string().max(20).default(""),
  current: z.boolean().default(false),
};

export const ResumeDocSchema = z.object({
  format: z.literal("jobim-v1"),
  basics: z.object({
    name: z.string().max(120).default(""),
    label: z.string().max(160).default(""),
    email: z.string().max(160).default(""),
    phone: z.string().max(60).default(""),
    location: z.string().max(120).default(""),
    links: z.array(z.object({ label: z.string().max(60), url: z.string().max(300) })).max(6).default([]),
  }),
  summary: z.string().max(2000).default(""),
  work: z
    .array(
      z.object({
        company: z.string().max(160).default(""),
        position: z.string().max(160).default(""),
        ...Dated,
        description: z.string().max(1500).default(""),
        bullets: z.array(z.string().max(400)).max(30).default([]),
      }),
    )
    .max(20)
    .default([]),
  skills: z.array(z.string().max(80)).max(60).default([]),
  languages: z.array(z.object({ name: z.string().max(60), level: z.string().max(40).default("") })).max(12).default([]),
  education: z
    .array(z.object({ degree: z.string().max(200).default(""), institution: z.string().max(200).default(""), ...Dated, notes: z.string().max(600).default("") }))
    .max(10)
    .default([]),
  military: z
    .array(z.object({ role: z.string().max(160).default(""), unit: z.string().max(160).default(""), ...Dated, notes: z.string().max(600).default("") }))
    .max(5)
    .default([]),
  other: z
    .array(z.object({ title: z.string().max(200).default(""), subtitle: z.string().max(200).default(""), ...Dated, notes: z.string().max(600).default("") }))
    .max(10)
    .default([]),
  design: z
    .object({ template: z.string().max(40).default("evergreen"), color: z.string().max(20).default("#37483d") })
    .default({ template: "evergreen", color: "#37483d" }),
  /** How the user labels this version in My resume. Not printed. */
  meta: z
    .object({ name: z.string().max(80).default(""), targetRole: z.string().max(120).default(""), primary: z.boolean().default(false) })
    .default({ name: "", targetRole: "", primary: false }),
});

export type ResumeDoc = z.infer<typeof ResumeDocSchema>;
export type WorkItem = ResumeDoc["work"][number];

export function emptyDoc(): ResumeDoc {
  return ResumeDocSchema.parse({ format: "jobim-v1", basics: {} });
}

const year = (d?: string | null) => (d ? d.slice(0, 7) : "");

/** Convert a parsed resume (JSON Resume shape, from the upload flow) into the builder format. */
/** Bullets pasted from another document often keep their own "•", which then prints twice. */
const cleanBullet = (b: string) => b.replace(/^[\s•·▪◦‣\-–—*]+/u, "").trim();

export function toDoc(data: unknown): ResumeDoc {
  const doc = toDocRaw(data);
  doc.work.forEach((w) => (w.bullets = w.bullets.map(cleanBullet).filter(Boolean)));
  return doc;
}

function toDocRaw(data: unknown): ResumeDoc {
  const d = (data ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (d.format === "jobim-v1") {
    const parsed = ResumeDocSchema.safeParse(d);
    return parsed.success ? parsed.data : emptyDoc();
  }
  const b = d.basics ?? {};
  return ResumeDocSchema.parse({
    format: "jobim-v1",
    basics: {
      name: b.name ?? "",
      label: b.label ?? "",
      email: b.email ?? "",
      phone: b.phone ?? "",
      location: [b.location?.city, b.location?.countryCode].filter(Boolean).join(", "),
      links: (b.profiles ?? []).slice(0, 6).map((p: any) => ({ label: p.network ?? "", url: p.url ?? "" })), // eslint-disable-line @typescript-eslint/no-explicit-any
    },
    summary: b.summary ?? "",
    work: (d.work ?? []).map((w: any) => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
      company: w.name ?? "",
      position: w.position ?? "",
      start: year(w.startDate),
      end: year(w.endDate),
      current: !w.endDate,
      description: w.summary ?? "",
      bullets: w.highlights ?? [],
    })),
    skills: [...new Set<string>((d.skills ?? []).flatMap((s: any) => (s.keywords?.length ? s.keywords : [s.name])).filter(Boolean))], // eslint-disable-line @typescript-eslint/no-explicit-any
    languages: (d.languages ?? []).map((l: any) => ({ name: l.language ?? "", level: l.fluency ?? "" })), // eslint-disable-line @typescript-eslint/no-explicit-any
    education: (d.education ?? []).map((e: any) => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
      degree: [e.studyType, e.area].filter(Boolean).join(", "),
      institution: e.institution ?? "",
      start: year(e.startDate),
      end: year(e.endDate),
      current: false,
      notes: "",
    })),
    other: (d.certificates ?? []).map((c: any) => ({ title: c.name ?? "", subtitle: c.issuer ?? "", start: "", end: year(c.date), current: false, notes: "" })), // eslint-disable-line @typescript-eslint/no-explicit-any
  });
}

/** "2020 – 2023", "2024 – Present", "2019". */
export function formatRange(start: string, end: string, current: boolean): string {
  const y = (s: string) => s.slice(0, 4);
  if (!start && !end) return current ? "Present" : "";
  if (current) return `${y(start)} – Present`;
  if (!start) return y(end);
  if (!end || y(start) === y(end)) return y(start);
  return `${y(start)} – ${y(end)}`;
}

/** Years spent in a role, for the experience facts used by matching. */
export function roleYears(w: { start: string; end: string; current: boolean }): number | null {
  const s = Number(w.start.slice(0, 4));
  const e = w.current ? new Date().getFullYear() : Number(w.end.slice(0, 4));
  if (!s || !e || e < s) return null;
  return Math.max(0.5, e - s);
}

export const LANGUAGE_LEVELS = ["Native", "Fluent", "Proficient", "Intermediate", "Basic"];

export const COLORS = [
  { id: "#37483d", name: "Forest" },
  { id: "#1f2f4a", name: "Navy" },
  { id: "#334155", name: "Slate" },
  { id: "#6b2737", name: "Burgundy" },
  { id: "#0f5f5c", name: "Teal" },
  { id: "#2b2b2b", name: "Charcoal" },
];

/** Plain-text rendering of the resume, for review prompts. */
export function docToText(doc: ResumeDoc): string {
  const b = doc.basics;
  const out: string[] = [b.name, b.label, [b.email, b.phone, b.location, ...b.links.map((l) => l.url)].filter(Boolean).join(" | "), ""];
  if (doc.summary) out.push("SUMMARY", doc.summary, "");
  if (doc.work.length) {
    out.push("PROFESSIONAL EXPERIENCE");
    for (const w of doc.work) {
      out.push(`${w.position}, ${w.company} (${formatRange(w.start, w.end, w.current)})`);
      if (w.description) out.push(w.description);
      for (const x of w.bullets) out.push(`• ${x}`);
      out.push("");
    }
  }
  if (doc.skills.length) out.push("SKILLS", doc.skills.join(", "), "");
  if (doc.languages.length) out.push("LANGUAGES", doc.languages.map((l) => `${l.name} (${l.level})`).join(", "), "");
  if (doc.education.length) out.push("EDUCATION", ...doc.education.map((e) => `${e.degree}, ${e.institution} (${formatRange(e.start, e.end, e.current)}) ${e.notes}`), "");
  if (doc.military.length) out.push("MILITARY SERVICE", ...doc.military.map((m) => `${m.role}, ${m.unit} (${formatRange(m.start, m.end, m.current)}) ${m.notes}`), "");
  if (doc.other.length) out.push("OTHER", ...doc.other.map((o) => `${o.title}, ${o.subtitle} ${o.notes}`), "");
  return out.join("\n");
}
