import "server-only";
import { z } from "zod/v4";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropic, MODELS } from "@/lib/ai/models";
import { aiModeFor } from "@/lib/ai/mode";
import { geminiJson } from "@/lib/ai/gemini";

export type JobInfo = { title: string; company: string; location: string | null; description: string; salaryMin: number | null; salaryMax: number | null };

/* ---------- Salary range ---------- */

export const SalarySchema = z.object({
  low: z.number().int().describe("25th percentile of the market for this role: gross ILS per month"),
  high: z.number().int().describe("75th percentile of the market for this role: gross ILS per month"),
  typical: z.number().int().describe("Most likely figure, gross ILS per month"),
  companyType: z.string().describe("What kind of employer this is, e.g. early startup, growth-stage tech, enterprise, multinational R&D center, staffing agency, public sector"),
  seniority: z.string().describe("The level the ad describes, e.g. junior, mid, senior, team lead"),
  confidence: z.enum(["low", "medium", "high"]).describe("How sure the estimate is, given how much the ad says"),
  basis: z.array(z.string()).describe("3 to 5 short reasons behind the range: role, level, company type, location, anything in the ad"),
  negotiation: z.array(z.string()).describe("2 or 3 practical tips for discussing salary for this role in Israel"),
});
export type Salary = z.infer<typeof SalarySchema>;

const SALARY_SYSTEM = `You estimate the monthly gross salary in Israel (ILS) for a job ad.
- Give the middle of the market: "low" is the 25th percentile and "high" the 75th, for this role, at this level, at this kind of company, in this location. Not the extremes.
- Keep it tight. For a clear role and level the gap between low and high should be about 15% of "typical" or less. Go wider only when the ad is genuinely vague, and then set confidence to "low" and say why in "basis".
- If the ad states a salary, the range must reflect it and confidence is "high".
- If salaries from similar Israeli ads are given, anchor to them and say so in "basis".
- This is an estimate, not live market data: set confidence honestly and keep it realistic, not optimistic.`;

/* ---------- Interview prep ---------- */

export const PrepSchema = z.object({
  overview: z.string().describe("Two or three sentences: what this interview process will most likely test, given the ad"),
  questions: z
    .array(
      z.object({
        question: z.string(),
        kind: z.enum(["behavioral", "role", "technical", "company"]),
        why: z.string().describe("Which requirement in the ad it probes"),
        howToAnswer: z.string().describe("How to answer well, pointing to specific real experience from the resume. If the resume has nothing for it, say how to answer honestly"),
      }),
    )
    .describe("10 to 14 likely questions, most likely first"),
  stories: z
    .array(z.object({ requirement: z.string(), story: z.string().describe("Which real experience from the resume to tell, as a STAR outline: situation, task, action, result") }))
    .describe("4 to 6 stories from the resume to have ready, each tied to a requirement"),
  topics: z
    .array(z.object({ topic: z.string(), why: z.string(), howToPrep: z.string() }))
    .describe("Skills or knowledge to brush up on before the interview, especially requirements the resume shows weakly or not at all"),
  questionsToAsk: z.array(z.string()).describe("4 to 6 good questions to ask the interviewer about this role and company"),
  avoid: z.array(z.string()).describe("3 or 4 common mistakes to avoid in this kind of interview"),
});
export type Prep = z.infer<typeof PrepSchema>;

const PREP_SYSTEM = `You prepare a candidate for an interview for a specific job, using their real resume.

HONESTY RULES:
- Every answer suggestion and story must come from experience that is actually in the resume. Never invent projects, numbers or skills.
- Where the ad asks for something the resume doesn't show, coach an honest answer (related experience, how they'd learn it) and list it under topics to prepare.`;

function jobBlock(job: JobInfo) {
  const salary = job.salaryMin || job.salaryMax ? `\nSalary stated in the ad: ${job.salaryMin ?? "?"}–${job.salaryMax ?? "?"}` : "";
  return `<job title="${job.title}" company="${job.company}" location="${job.location ?? "not stated"}">${salary}
${job.description.slice(0, 9000)}
</job>`;
}

async function run<T>(system: string, user: string, schema: z.ZodType<T>, maxTokens: number): Promise<T> {
  const mode = aiModeFor("review");
  if (mode === "gemini") {
    const js = JSON.stringify(z.toJSONSchema(schema), null, 1);
    return geminiJson(`${system}\n\nReturn ONLY one JSON object inside a single \`\`\`json code block, matching this JSON Schema exactly:\n\n${js}\n\n${user}`, schema, "thorough");
  }
  if (mode === "manual") throw new Error("This needs an AI key. Add GEMINI_API_KEY in Vercel.");
  const msg = await anthropic().messages.parse({
    model: MODELS.writer,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
    output_config: { format: zodOutputFormat(schema) },
  });
  if (!msg.parsed_output) throw new Error("The AI didn't return a valid answer");
  return msg.parsed_output as T;
}

export type Market = { n: number; p25: number; median: number; p75: number; titles: string[] };

export const estimateSalary = (job: JobInfo, market: Market | null) =>
  run(
    SALARY_SYSTEM,
    `${jobBlock(job)}${
      market
        ? `\n\nSalaries published in ${market.n} similar Israeli ads (monthly gross ILS): 25th percentile ${market.p25}, median ${market.median}, 75th percentile ${market.p75}. Example titles: ${market.titles.join("; ")}.`
        : "\n\nNo similar ads with a published salary were found."
    }`,
    SalarySchema,
    1500,
  );

export const prepareInterview = (job: JobInfo, resumeText: string, stage: string) =>
  run(PREP_SYSTEM, `${jobBlock(job)}\n\nInterview stage: ${stage}\n\n<resume>\n${resumeText}\n</resume>`, PrepSchema, 6000);
