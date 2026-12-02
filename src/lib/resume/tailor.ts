import "server-only";
import { z } from "zod/v4";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropic, MODELS } from "@/lib/ai/models";
import { aiModeFor } from "@/lib/ai/mode";
import { geminiJson } from "@/lib/ai/gemini";
import { findTerms } from "@/lib/match/terms";
import type { ResumeDoc } from "./doc";

/**
 * Tailoring rewrites and reorders what is already in the resume for one target role.
 * The model works on numbered lines; the code rebuilds the resume from them, so it can't
 * add a job, a bullet or a skill. Any rewritten line that names a tool the resume and the
 * confirmed facts don't mention is thrown out and the original line is kept.
 */
export const TailorSchema = z.object({
  summary: z.string().describe("The summary rewritten for the target role, using only facts in the resume"),
  work: z
    .array(
      z.object({
        role: z.number().int().describe("The role number from the request"),
        bullets: z
          .array(z.object({ from: z.number().int().describe("Number of the original bullet"), text: z.string().describe("That bullet reworded for the target role") }))
          .describe("Every bullet of this role, most relevant to the target first"),
      }),
    )
    .describe("Every role from the request"),
  skillsOrder: z.array(z.string()).describe("The owner's existing skills, most relevant to the target first. Copy names exactly; never add a skill"),
  gaps: z
    .array(
      z.object({
        requirement: z.string().describe("Something the target role usually asks for, or the job ad asks for"),
        status: z.enum(["missing", "partial"]).describe("missing: not in the resume at all. partial: something close is there"),
        advice: z.string().describe("What to do about it honestly: how to learn it, or what related experience to mention if true"),
      }),
    )
    .describe("What this resume lacks for the target role, most important first"),
  changes: z.array(z.string()).describe("Short list of what was changed and why"),
});
export type Tailor = z.infer<typeof TailorSchema>;

const SYSTEM = `You tailor a resume to a target role.

HONESTY RULES — these override everything else:
- Use only facts that are in the resume. Never add a tool, skill, number, title, team size, scope or achievement.
- You may reword, reorder and emphasize: lead with what is most relevant to the target, use the target role's vocabulary only where it truly describes what the owner did.
- Keep every role and every bullet; you decide their order inside each role, not whether they exist.
- Anything important for the role that the resume doesn't show goes into "gaps", never into the resume.`;

function body(doc: ResumeDoc, role: string, jobAd?: string) {
  const lines: string[] = [`SUMMARY: ${doc.summary || "(none)"}`, ""];
  doc.work.forEach((w, i) => {
    lines.push(`ROLE ${i}: ${w.position}, ${w.company}${w.description ? ` — ${w.description}` : ""}`);
    w.bullets.forEach((b, j) => lines.push(`  BULLET ${j}: ${b}`));
  });
  lines.push("", `SKILLS: ${doc.skills.join(", ") || "(none)"}`);
  return `TARGET ROLE: ${role}
${jobAd ? `\n<job_ad>\n${jobAd.slice(0, 6000)}\n</job_ad>\n` : ""}
<resume>
${lines.join("\n")}
</resume>`;
}

async function runModel(doc: ResumeDoc, role: string, jobAd?: string): Promise<Tailor> {
  const mode = aiModeFor("review");
  if (mode === "gemini") {
    const schema = JSON.stringify(z.toJSONSchema(TailorSchema), null, 1);
    return geminiJson(
      `${SYSTEM}\n\nReturn ONLY one JSON object inside a single \`\`\`json code block, matching this JSON Schema exactly:\n\n${schema}\n\n${body(doc, role, jobAd)}`,
      TailorSchema,
      "thorough",
    );
  }
  if (mode === "manual") throw new Error("Tailoring needs an AI key. Add GEMINI_API_KEY in Vercel.");
  const msg = await anthropic().messages.parse({
    model: MODELS.writer,
    max_tokens: 6000,
    system: SYSTEM,
    messages: [{ role: "user", content: body(doc, role, jobAd) }],
    output_config: { format: zodOutputFormat(TailorSchema) },
  });
  if (!msg.parsed_output) throw new Error("Model did not return a tailored resume");
  return msg.parsed_output;
}

/** Builds the tailored copy from the model's answer, keeping only honest changes. */
export async function tailorResume(doc: ResumeDoc, role: string, factLabels: string[], jobAd?: string) {
  const t = await runModel(doc, role, jobAd);

  // Tools the owner can claim: whatever the resume or their confirmed facts already name.
  const source = [doc.summary, ...doc.work.flatMap((w) => [w.position, w.description, ...w.bullets]), ...doc.skills, ...factLabels].join(" \n ");
  const allowed = new Set(findTerms(source).map((x) => x.name));
  const honest = (text: string) => findTerms(text).every((x) => allowed.has(x.name));
  let reverted = 0;

  const next: ResumeDoc = structuredClone(doc);
  if (t.summary.trim() && honest(t.summary)) next.summary = t.summary.trim();
  else if (t.summary.trim()) reverted++;

  next.work = doc.work.map((w, i) => {
    const plan = t.work.find((x) => x.role === i);
    if (!plan) return { ...w };
    const used = new Set<number>();
    const bullets: string[] = [];
    for (const b of plan.bullets) {
      if (b.from < 0 || b.from >= w.bullets.length || used.has(b.from)) continue;
      used.add(b.from);
      if (b.text.trim() && honest(b.text)) bullets.push(b.text.trim());
      else {
        bullets.push(w.bullets[b.from]);
        if (b.text.trim()) reverted++;
      }
    }
    // Nothing is ever dropped: bullets the model skipped go last, unchanged.
    w.bullets.forEach((b, j) => !used.has(j) && bullets.push(b));
    return { ...w, bullets };
  });

  const have = new Map(doc.skills.map((s) => [s.toLowerCase(), s]));
  const ordered = t.skillsOrder.map((s) => have.get(s.trim().toLowerCase())).filter((s): s is string => !!s);
  next.skills = [...new Set([...ordered, ...doc.skills])];

  // Skills you've confirmed you have and the ad asks for, but the resume never mentions: add them to Skills.
  // They're yours (confirmed facts), so showing them is honest; this is what closes the gap to the potential score.
  if (jobAd) {
    const wanted = new Set(findTerms(jobAd).map((x) => x.name));
    const shown = new Set(findTerms(source.replace(factLabels.join(" \n "), "")).map((x) => x.name));
    for (const label of factLabels) {
      const terms = findTerms(` ${label} `);
      if (terms.some((x) => wanted.has(x.name) && !shown.has(x.name)) && !next.skills.some((k) => k.toLowerCase() === label.toLowerCase())) {
        next.skills.push(label);
      }
    }
  }

  return { doc: next, gaps: t.gaps, changes: t.changes, reverted };
}
