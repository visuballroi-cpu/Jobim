import "server-only";
import { z } from "zod/v4";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropic, MODELS } from "@/lib/ai/models";
import { aiModeFor } from "@/lib/ai/mode";
import { geminiJson } from "@/lib/ai/gemini";

/** Every requirement in a job ad, checked against one resume and the owner's confirmed facts. */
export const JobFitSchema = z.object({
  requirements: z
    .array(
      z.object({
        requirement: z.string().describe("One requirement from the job ad, short, in English"),
        importance: z.enum(["must", "nice"]).describe("must: required. nice: an advantage / preferred"),
        status: z
          .enum(["shown", "unshown", "partial", "missing"])
          .describe("shown: the resume shows it. unshown: not in the resume but in the confirmed facts. partial: something close is there. missing: neither"),
        evidence: z.string().describe("Where it is in the resume or facts, or what is close. Empty if missing"),
      }),
    )
    .describe("Every requirement and qualification the ad lists, in the ad's order"),
  summary: z.string().describe("Two sentences: how well this resume fits, and the single most useful honest change"),
});
export type JobFit = z.infer<typeof JobFitSchema>;

const SYSTEM = `You read a job ad and check each requirement against a resume.

HONESTY RULES:
- "shown" only when the resume actually shows it. "unshown" only when the confirmed facts list it and the resume doesn't.
- Never assume a skill from a job title or seniority. If it isn't written, it isn't there.
- Be specific in "evidence": quote or name the line.`;

function body(job: { title: string; company: string; description: string }, resumeText: string, facts: string[]) {
  return `<job title="${job.title}" company="${job.company}">
${job.description.slice(0, 9000)}
</job>

<resume>
${resumeText}
</resume>

<confirmed_facts>
${facts.join(", ") || "(none)"}
</confirmed_facts>`;
}

export async function analyzeJobFit(job: { title: string; company: string; description: string }, resumeText: string, facts: string[]): Promise<JobFit> {
  const mode = aiModeFor("rewrite");
  if (mode === "gemini") {
    const schema = JSON.stringify(z.toJSONSchema(JobFitSchema), null, 1);
    return geminiJson(
      `${SYSTEM}\n\nReturn ONLY one JSON object inside a single \`\`\`json code block, matching this JSON Schema exactly:\n\n${schema}\n\n${body(job, resumeText, facts)}`,
      JobFitSchema,
      "quick",
    );
  }
  if (mode === "manual") throw new Error("Reading the job ad needs an AI key. Add GEMINI_API_KEY in Vercel.");
  const msg = await anthropic().messages.parse({
    model: MODELS.fast,
    max_tokens: 3000,
    system: SYSTEM,
    messages: [{ role: "user", content: body(job, resumeText, facts) }],
    output_config: { format: zodOutputFormat(JobFitSchema) },
  });
  if (!msg.parsed_output) throw new Error("Model did not return an analysis");
  return msg.parsed_output;
}
