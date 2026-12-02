import { distanceKm } from "@/lib/geo/cities";
import { findTerms, termsFromLabels, type Term } from "./terms";

export const ALGO_VERSION = "kw-1";

export type Mark = "have" | "close" | "miss";
export type RequirementMark = { name: string; mark: Mark; note?: string };

export type MatchResult = {
  score: number;
  marks: RequirementMark[];
  parts: { skills: number; title: number; experience: number; conditions: number };
  distanceKm: number | null;
  capped: boolean;
};

export type MatchProfile = {
  facts: { kind: string; label: string; years: number | null }[];
  targetRoles: string[];
  workModes: string[];
  jobLanguages: string[];
  homeLat: number | null;
  homeLng: number | null;
  maxDistanceKm: number | null;
};

export type MatchJob = {
  title: string;
  description: string;
  skills: string[];
  work_mode: string | null;
  language: string | null;
  lat: number | null;
  lng: number | null;
};

const WEIGHTS = { skills: 0.55, title: 0.25, experience: 0.1, conditions: 0.1 };

const ROLE_SYNONYMS: Record<string, string> = {
  dev: "developer", developer: "developer", engineer: "developer", programmer: "developer", "מפתח": "developer", "מפתחת": "developer",
  backend: "backend", "back-end": "backend", "back end": "backend", "server": "backend",
  frontend: "frontend", "front-end": "frontend", "front end": "frontend",
  fullstack: "fullstack", "full-stack": "fullstack", "full stack": "fullstack",
  qa: "qa", tester: "qa", "בודק": "qa",
  devops: "devops", sre: "devops", platform: "devops",
  data: "data", analyst: "analyst", "אנליסט": "analyst", scientist: "scientist",
  product: "product", manager: "manager", lead: "lead", "ראש": "lead",
};

function roleTokens(s: string): Set<string> {
  const t = s.toLowerCase().replace(/full[- ]stack|back[- ]end|front[- ]end/g, (m) => m.replace(/[- ]/, ""));
  return new Set(
    t
      .split(/[^\p{L}\p{N}+#.]+/u)
      .filter((w) => w.length > 1 && !["senior", "junior", "sr", "jr", "mid", "the", "and", "for", "of"].includes(w))
      .map((w) => ROLE_SYNONYMS[w] ?? w),
  );
}

function titleSimilarity(jobTitle: string, roles: string[]): number {
  if (!roles.length) return 0.5;
  const job = roleTokens(jobTitle);
  let best = 0;
  for (const r of roles) {
    const role = roleTokens(r);
    if (!role.size) continue;
    let hit = 0;
    role.forEach((w) => job.has(w) && hit++);
    best = Math.max(best, hit / role.size);
  }
  return best;
}

function requiredYears(text: string): number | null {
  const m = text.match(/(\d{1,2})\s*\+?\s*(?:years|yrs|שנות|שנים)/i);
  return m ? Number(m[1]) : null;
}

export function scoreJob(job: MatchJob, profile: MatchProfile): MatchResult {
  const text = `${job.title}\n${job.description}\n${job.skills.join(", ")}`;

  // --- Skills: every vocabulary term the job mentions, marked against the user's facts.
  const jobTerms: Term[] = [...new Map([...findTerms(text), ...termsFromLabels(job.skills)].map((t) => [t.name, t])).values()];
  const skillFacts = profile.facts.filter((f) => ["skill", "tool", "language", "certification", "project", "experience"].includes(f.kind));
  const userTerms = termsFromLabels(skillFacts.map((f) => f.label));
  const userNames = new Set(userTerms.map((t) => t.name));
  const userGroups = new Map<string, string>();
  userTerms.forEach((t) => t.group && !userGroups.has(t.group) && userGroups.set(t.group, t.name));

  const marks: RequirementMark[] = jobTerms.map((t) => {
    if (userNames.has(t.name)) return { name: t.name, mark: "have" };
    if (t.group && userGroups.has(t.group)) return { name: t.name, mark: "close", note: `You have ${userGroups.get(t.group)}` };
    return { name: t.name, mark: "miss" };
  });
  const skills = marks.length
    ? marks.reduce((s, m) => s + (m.mark === "have" ? 1 : m.mark === "close" ? 0.5 : 0), 0) / marks.length
    : 0.5; // nothing recognizable in the posting: neutral

  // --- Title vs target roles.
  const title = titleSimilarity(job.title, profile.targetRoles);

  // --- Experience years.
  const need = requiredYears(text);
  const userYears = Math.max(0, ...profile.facts.filter((f) => f.kind === "experience" && f.years).map((f) => Number(f.years)));
  const experience = need === null ? 0.7 : userYears === 0 ? 0.5 : Math.min(1, userYears / need);

  // --- Conditions: work mode, language, distance.
  let conditions = 1;
  if (job.work_mode && profile.workModes.length && !profile.workModes.includes(job.work_mode)) conditions -= 0.5;
  if (job.language && profile.jobLanguages.length && !profile.jobLanguages.includes(job.language)) conditions -= 0.3;
  let dist: number | null = null;
  if (profile.homeLat != null && profile.homeLng != null && job.lat != null && job.lng != null) {
    dist = Math.round(distanceKm(profile.homeLat, profile.homeLng, job.lat, job.lng));
    if (profile.maxDistanceKm && dist > profile.maxDistanceKm && job.work_mode !== "remote") conditions -= 0.4;
  }
  conditions = Math.max(0, conditions);

  let score = 100 * (WEIGHTS.skills * skills + WEIGHTS.title * title + WEIGHTS.experience * experience + WEIGHTS.conditions * conditions);
  // Deal-breaker cap: the posting asks for far more years than the user has.
  const capped = need !== null && userYears > 0 && need - userYears >= 3;
  if (capped) score = Math.min(score, 40);

  return {
    score: Math.round(score),
    marks: marks.sort((a, b) => ["have", "close", "miss"].indexOf(a.mark) - ["have", "close", "miss"].indexOf(b.mark)),
    parts: { skills, title, experience, conditions },
    distanceKm: dist,
    capped,
  };
}
