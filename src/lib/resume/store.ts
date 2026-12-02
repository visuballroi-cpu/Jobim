import type { SupabaseClient } from "@supabase/supabase-js";
import type { Critique } from "./schema";
import { toDoc, type ResumeDoc } from "./doc";

export type SavedResume = {
  id: string;
  doc: ResumeDoc;
  quality: Critique | null;
  createdAt: string;
  name: string;
  targetRole: string;
  primary: boolean;
};

/** All of the user's own resume versions. The main one first, then newest first. */
export async function listResumes(supabase: SupabaseClient): Promise<SavedResume[]> {
  const { data } = await supabase.from("resumes").select("id, data, quality, created_at").eq("kind", "master").order("created_at", { ascending: false });
  const rows = (data ?? []).map((r) => {
    const doc = toDoc(r.data);
    return {
      id: r.id as string,
      doc,
      quality: (r.quality as Critique | null) ?? null,
      createdAt: r.created_at as string,
      name: doc.meta.name || "My resume",
      targetRole: doc.meta.targetRole,
      primary: doc.meta.primary,
    };
  });
  // With no main resume marked, the newest one acts as main.
  if (rows.length && !rows.some((r) => r.primary)) rows[0].primary = true;
  return rows.sort((a, b) => Number(b.primary) - Number(a.primary));
}

/** The resume with this id, or the main one. */
export async function loadResume(supabase: SupabaseClient, id?: string | null): Promise<{ all: SavedResume[]; current: SavedResume | null }> {
  const all = await listResumes(supabase);
  const current = (id && all.find((r) => r.id === id)) || all[0] || null;
  return { all, current };
}

export const pickId = (v: string | string[] | undefined) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);
