import { createHash } from "crypto";
import { findCity } from "@/lib/geo/cities";

/** A job in the shape of the `jobs` table, ready to upsert. */
export type JobRow = {
  source: string;
  external_id: string;
  url: string | null;
  title: string;
  company_name: string;
  location: string | null;
  lat: number | null;
  lng: number | null;
  work_mode: "onsite" | "hybrid" | "remote" | null;
  employment_type: string | null;
  language: "he" | "en";
  description: string;
  salary_min: number | null;
  salary_max: number | null;
  posted_at: string | null;
  skills: string[];
  dedupe_hash: string;
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/\b(ltd|inc|llc|בע"מ|בעמ)\b/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Same company + same title = same job, even when it appears on several boards. */
export function dedupeHash(company: string, title: string): string {
  return createHash("sha1").update(`${norm(company)}|${norm(title)}`).digest("hex").slice(0, 20);
}

export function detectLanguage(text: string): "he" | "en" {
  const sample = text.slice(0, 2000);
  const hebrew = (sample.match(/[֐-׿]/g) ?? []).length;
  const latin = (sample.match(/[A-Za-z]/g) ?? []).length;
  return hebrew > latin * 0.5 ? "he" : "en";
}

export function detectWorkMode(...texts: (string | null | undefined)[]): JobRow["work_mode"] {
  const t = texts.filter(Boolean).join(" ").toLowerCase();
  if (/hybrid|היברידי|היברידית/.test(t)) return "hybrid";
  if (/\bremote\b|work from home|מהבית|מרחוק/.test(t)) return "remote";
  return null;
}

/** Resolve coordinates: use the board's own when given, otherwise match the city name. */
export function locate(location: string | null, lat?: number | null, lng?: number | null) {
  if (typeof lat === "number" && typeof lng === "number" && lat !== 0) return { lat, lng };
  const city = findCity(location);
  return city ? { lat: city.lat, lng: city.lng } : { lat: null, lng: null };
}

export const clean = (s: unknown): string => (typeof s === "string" ? s.replace(/\s+\n/g, "\n").trim() : "");
