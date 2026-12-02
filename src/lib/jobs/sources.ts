import { clean, dedupeHash, detectLanguage, detectWorkMode, locate, type JobRow } from "./normalize";

/**
 * Each source = one Apify actor + how to build its input + how to map its output.
 * Swapping a scraper means changing one entry here.
 */
export type Source = {
  id: "drushim" | "linkedin" | "alljobs" | "jobmaster";
  actor: string; // "username~actor-name"
  input: (queries: string[]) => Record<string, unknown>;
  map: (item: Record<string, unknown>) => JobRow | null;
};

type Rec = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export const SOURCES: Source[] = [
  {
    id: "drushim",
    actor: "memo23~drushim-scraper",
    input: (queries) => ({
      query: queries,
      maxItems: 150,
      maxAgeMinutes: 60 * 26, // posted in the last ~day (runs daily)
      includeExtendedMatches: false,
      excludeEmptyFields: true,
    }),
    map: (it: Rec) => {
      const title = str(it.title) ?? str(it.fullTitle);
      const company = str(it.companyName) ?? "Confidential company";
      const id = str(it.jobId) ?? str(it.jobHash);
      if (!title || !id) return null;
      const addr = (Array.isArray(it.addresses) ? it.addresses[0] : null) as Rec | null;
      const location = str(addr?.cityEnglish) ?? str(addr?.city) ?? (Array.isArray(it.regions) ? str(it.regions[0]) : null);
      const description = [clean(it.descriptionText), clean(it.requirementsText)].filter(Boolean).join("\n\nRequirements:\n");
      const { lat, lng } = locate(location, num(addr?.latitude), num(addr?.longitude));
      const salary = num(it.salaryValue);
      return {
        source: "drushim",
        external_id: id,
        url: str(it.url) ?? str(it.applyUrl),
        title,
        company_name: company,
        location,
        lat,
        lng,
        work_mode: detectWorkMode(title, description),
        employment_type: Array.isArray(it.scope) ? (it.scope as string[]).join(", ") : null,
        language: detectLanguage(`${title} ${description}`),
        description,
        salary_min: salary,
        salary_max: salary,
        posted_at: str(it.postedDate) ?? str(it.bumpedDate),
        skills: Array.isArray(it.skills) ? (it.skills as string[]).filter((s) => typeof s === "string") : [],
        dedupe_hash: dedupeHash(company, title),
      };
    },
  },
  {
    id: "linkedin",
    actor: "hydedata~linkedin-jobs-scraper",
    input: (queries) => ({
      searchQueries: queries,
      locations: ["Israel"],
      maxJobsPerSearch: 40,
      postedWithin: "day",
      includeDetails: true,
      excludeStaffingAgencies: false,
    }),
    map: (it: Rec) => {
      const title = str(it.title);
      const company = str(it.companyName) ?? "Confidential company";
      const id = str(it.id) ?? (typeof it.id === "number" ? String(it.id) : null);
      if (!title || !id) return null;
      const location = str(it.location);
      const description = clean(it.description);
      const wt = (str(it.workplaceType) ?? "").toLowerCase();
      const work_mode = wt.includes("remote") ? "remote" : wt.includes("hybrid") ? "hybrid" : wt.includes("site") ? "onsite" : detectWorkMode(title, description);
      const { lat, lng } = locate(location);
      return {
        source: "linkedin",
        external_id: id,
        url: str(it.url),
        title,
        company_name: company,
        location,
        lat,
        lng,
        work_mode,
        employment_type: str(it.employmentType),
        language: detectLanguage(`${title} ${description}`),
        description,
        salary_min: num(it.salaryMin),
        salary_max: num(it.salaryMax),
        posted_at: str(it.postedAt),
        skills: Array.isArray(it.skills) ? (it.skills as string[]).filter((s) => typeof s === "string") : [],
        dedupe_hash: dedupeHash(company, title),
      };
    },
  },
  {
    id: "alljobs",
    actor: "memo23~alljobs-scraper",
    input: (queries) => ({
      searchTerms: queries,
      postedWithinDays: 2,
      excludeAgencies: false,
      maxItems: 120,
      maxConcurrency: 6,
    }),
    map: (it: Rec) => {
      const title = str(it.title);
      const company = str(it.company) ?? "Confidential company";
      const id = str(it.jobId) ?? (typeof it.jobId === "number" ? String(it.jobId) : null);
      if (!title || !id || (it.type && it.type !== "job")) return null;
      const location = str(it.locality) ?? (Array.isArray(it.locations) ? str(it.locations[0]) : null) ?? str(it.region);
      const description = [clean(it.description), clean(it.requirements)].filter(Boolean).join("\n\nRequirements:\n");
      const wt = (str(it.workplaceType) ?? "").toLowerCase();
      const work_mode = wt.includes("remote") ? "remote" : wt.includes("hybrid") ? "hybrid" : wt ? "onsite" : detectWorkMode(title, description);
      const { lat, lng } = locate(location);
      return {
        source: "alljobs",
        external_id: id,
        url: str(it.url),
        title,
        company_name: company,
        location,
        lat,
        lng,
        work_mode,
        employment_type: str(it.employmentType) ?? (Array.isArray(it.jobTypes) ? (it.jobTypes as string[]).join(", ") : null),
        language: str(it.language) === "en" ? "en" : detectLanguage(`${title} ${description}`),
        description,
        salary_min: null,
        salary_max: null,
        posted_at: str(it.datePosted),
        skills: [],
        dedupe_hash: dedupeHash(company, title),
      };
    },
  },
  {
    id: "jobmaster",
    actor: "getascraper~jobmaster-scraper",
    input: (queries) => ({
      searchQueries: queries,
      enrichDetail: true,
      outputMode: "compact",
      maxDescriptionChars: 8000,
      maxItems: 120,
      maxItemsPerQuery: 30,
      maxPagesPerInput: 2,
    }),
    map: (it: Rec) => {
      const title = str(it.title);
      const company = str(it.companyName) ?? "Confidential company";
      const id = str(it.jobId) ?? (typeof it.jobId === "number" ? String(it.jobId) : null);
      if (!title || !id || (it.status && it.status !== "ok")) return null;
      const location = str(it.location);
      const description = [clean(it.descriptionText), clean(it.requirementsText)].filter(Boolean).join("\n\nRequirements:\n");
      const { lat, lng } = locate(location);
      return {
        source: "jobmaster",
        external_id: id,
        url: str(it.url) ?? str(it.applyUrl),
        title,
        company_name: company,
        location,
        lat,
        lng,
        work_mode: it.remote === true ? "remote" : detectWorkMode(title, description),
        employment_type: str(it.employmentType),
        language: detectLanguage(`${title} ${description}`),
        description,
        salary_min: num(it.salaryMin),
        salary_max: num(it.salaryMax),
        posted_at: str(it.postedAt),
        skills: [],
        dedupe_hash: dedupeHash(company, title),
      };
    },
  },
];

export const sourceById = (id: string) => SOURCES.find((s) => s.id === id);
