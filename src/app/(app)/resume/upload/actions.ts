"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { aiModeFor } from "@/lib/ai/mode";
import { buildParsePrompt, fileToText, parseResume, readPastedParse } from "@/lib/resume/parse";
import type { ParseResult } from "@/lib/resume/schema";
import { toDoc } from "@/lib/resume/doc";
import { listResumes } from "@/lib/resume/store";

export type UploadState = {
  error?: string;
  /** Manual mode: the prompt to run in Claude, and the stored file to attach the result to. */
  manual?: { prompt: string; filePath: string };
};

async function requireUser() {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  if (!user) redirect("/login");
  return { supabase, user };
}

async function saveParsed(filePath: string, parsed: ParseResult, keepCritique = true): Promise<{ error?: string; id?: string }> {
  const { supabase, user } = await requireUser();
  // Each upload becomes its own named version in My resume.
  const doc = toDoc(parsed.resume);
  const fileName = filePath.split("/").pop()?.replace(/^\d+-/, "").replace(/\.(pdf|docx)$/i, "").replace(/_/g, " ").trim();
  const existing = await listResumes(supabase);
  doc.meta = { name: (fileName || "Uploaded resume").slice(0, 80), targetRole: "", primary: existing.length === 0 };
  const { data: row, error: resErr } = await supabase
    .from("resumes")
    .insert({ user_id: user.id, kind: "master", language: "en", file_path: filePath, data: doc, quality: keepCritique ? parsed.critique : null })
    .select("id")
    .single();
  if (resErr) return { error: resErr.message };

  // Replace unverified facts from a previous upload; keep facts the user already confirmed.
  await supabase.from("facts").delete().eq("user_id", user.id).eq("verified", false);
  if (parsed.facts.length) {
    const { error: factErr } = await supabase.from("facts").insert(
      parsed.facts.map((f) => ({
        user_id: user.id,
        kind: f.kind,
        label: f.label,
        level: f.level,
        years: f.years,
        details: { evidence: f.evidence },
        source: "resume",
        verified: false,
      })),
    );
    if (factErr) return { error: factErr.message };
  }

  await supabase.from("profiles").upsert({ user_id: user.id, full_name: parsed.resume.basics.name }, { onConflict: "user_id" });
  return { id: row.id };
}

export async function uploadResume(_prev: UploadState, formData: FormData): Promise<UploadState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a PDF or DOCX file." };

  const { supabase, user } = await requireUser();

  let text: string;
  try {
    text = await fileToText(file);
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (text.trim().length < 200) return { error: "We couldn't read text from this file. If it's a scanned PDF, upload a text-based version." };

  const safeName = file.name.replace(/[^\w.\-]+/g, "_");
  const filePath = `${user.id}/${Date.now()}-${safeName}`;
  const { error: upErr } = await supabase.storage.from("resumes").upload(filePath, file);
  if (upErr) return { error: `Saving the file failed: ${upErr.message}` };

  const mode = aiModeFor("parse");
  if (mode === "manual") {
    return { manual: { prompt: buildParsePrompt(text), filePath } };
  }

  let parsed: ParseResult;
  try {
    parsed = await parseResume(text);
  } catch (e) {
    return { error: `Resume analysis failed: ${(e as Error).message}` };
  }
  // When the file was read by Gemini, the review comes from Claude as the next step.
  const sameModel = mode === aiModeFor("review");
  const saved = await saveParsed(filePath, parsed, sameModel);
  if (saved.error) return { error: saved.error };
  redirect(sameModel ? `/resume?id=${saved.id}` : `/resume/review?id=${saved.id}&new=1`);
}

export type ImportState = { error?: string };

/** Manual mode: the user pastes Claude's answer; we validate it with the same schema the API uses. */
export async function importParsed(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const pasted = String(formData.get("answer") ?? "");
  const filePath = String(formData.get("filePath") ?? "");
  if (!pasted.trim()) return { error: "Paste Claude's answer first." };
  const { user } = await requireUser();
  if (!filePath.startsWith(`${user.id}/`)) return { error: "Upload your resume again and retry." };

  let parsed: ParseResult;
  try {
    parsed = readPastedParse(pasted);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const saved = await saveParsed(filePath, parsed);
  if (saved.error) return { error: saved.error };
  redirect(`/resume?id=${saved.id}`);
}
