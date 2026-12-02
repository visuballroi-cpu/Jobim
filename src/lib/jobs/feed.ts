import { connection } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { scoreJob, type MatchProfile, type MatchResult } from "@/lib/match/score";
import { loadResume } from "@/lib/resume/store";
import { docToText } from "@/lib/resume/doc";

export type FeedJob = {
  id: string;
  source: string;
  url: string | null;
  title: string;
  company_name: string;
  location: string | null;
  lat: number | null;
  lng: number | null;
  work_mode: string | null;
  language: string | null;
  description: string;
  skills: string[];
  posted_at: string | null;
  created_at: string;
  dedupe_hash: string;
};

export type FeedRow = { job: FeedJob; match: MatchResult };

export type Feed = {
  rows: FeedRow[];
  profile: MatchProfile;
  savedIds: Set<string>;
  usingUnverified: boolean;
  hasHome: boolean;
  /** The resume version the scores are measured against, and the others to pick from. */
  resume: { id: string; name: string } | null;
  resumes: { id: string; name: string }[];
};

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 36e5).toISOString();
}

/** Loads the user's recent jobs, de-duplicates across boards, and scores each against their facts. */
/** Everything needed to score jobs for this user against one resume version. */
export async function loadMatchContext(supabase: SupabaseClient, resumeId?: string | null) {
  const [{ data: facts }, { data: profile }, { all: resumes, current: resume }] = await Promise.all([
    supabase.from("facts").select("kind, label, years, verified"),
    supabase.from("profiles").select("*").maybeSingle(),
    loadResume(supabase, resumeId),
  ]);
  const verified = (facts ?? []).filter((x) => x.verified);
  const matchProfile: MatchProfile = {
    facts: (verified.length ? verified : facts ?? []).map((x) => ({ kind: x.kind, label: x.label, years: x.years })),
    resumeText: resume ? docToText(resume.doc) : undefined,
    targetRoles: profile?.target_roles ?? [],
    workModes: profile?.work_modes ?? [],
    jobLanguages: profile?.job_languages ?? [],
    homeLat: profile?.home_lat ?? null,
    homeLng: profile?.home_lng ?? null,
    maxDistanceKm: profile?.max_distance_km ?? null,
  };
  return {
    matchProfile,
    profile,
    usingUnverified: verified.length === 0 && (facts ?? []).length > 0,
    resume,
    resumes,
    confirmedFacts: verified.map((x) => x.label),
  };
}

/** Loads the user's recent jobs, de-duplicates across boards, and scores each against one resume version. */
export async function loadFeed(supabase: SupabaseClient, resumeId?: string | null): Promise<Feed> {
  await connection(); // per-user, time-relative data: always computed at request time
  const [{ data: jobs }, { data: apps }, ctx] = await Promise.all([
    supabase.from("jobs").select("*").gte("created_at", daysAgoIso(21)).order("created_at", { ascending: false }).limit(500),
    supabase.from("applications").select("job_id"),
    loadMatchContext(supabase, resumeId),
  ]);
  const { matchProfile, profile, resume, resumes } = ctx;
  const excluded = new Set<string>((profile?.excluded_companies ?? []).map((c: string) => c.toLowerCase()));

  // Same job on several boards: keep the copy with the fullest description.
  const byHash = new Map<string, FeedJob>();
  for (const j of (jobs ?? []) as FeedJob[]) {
    const prev = byHash.get(j.dedupe_hash);
    if (!prev || j.description.length > prev.description.length) byHash.set(j.dedupe_hash, j);
  }

  const rows = [...byHash.values()]
    .filter((j) => !excluded.has(j.company_name.toLowerCase()))
    .map((job) => ({ job, match: scoreJob(job, matchProfile) }));

  return {
    rows,
    profile: matchProfile,
    savedIds: new Set((apps ?? []).map((a) => a.job_id)),
    usingUnverified: ctx.usingUnverified,
    hasHome: matchProfile.homeLat !== null,
    resume: resume && { id: resume.id, name: resume.name },
    resumes: resumes.map((r) => ({ id: r.id, name: r.name })),
  };
}

export function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 36e5);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}
