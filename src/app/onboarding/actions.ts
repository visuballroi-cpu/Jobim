"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fileToText, parseResume } from "@/lib/resume/parse";

export type UploadState = { error?: string };

export async function uploadResume(_prev: UploadState, formData: FormData): Promise<UploadState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a PDF or DOCX file" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  let text: string;
  try {
    text = await fileToText(file);
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (text.trim().length < 200) return { error: "We couldn't read text from this file. If it's a scanned PDF, upload a text-based version." };

  const path = `${user.id}/${Date.now()}-${file.name}`;
  const { error: upErr } = await supabase.storage.from("resumes").upload(path, file);
  if (upErr) return { error: `Saving the file failed: ${upErr.message}` };

  let parsed;
  try {
    parsed = await parseResume(text);
  } catch (e) {
    return { error: `Resume analysis failed: ${(e as Error).message}` };
  }

  const { error: resErr } = await supabase.from("resumes").insert({
    user_id: user.id,
    kind: "master",
    language: "en",
    file_path: path,
    data: parsed.resume,
    quality: parsed.critique,
  });
  if (resErr) return { error: resErr.message };

  // Replace unverified facts from a previous upload; keep facts the user already verified.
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

  await supabase
    .from("profiles")
    .upsert({ user_id: user.id, full_name: parsed.resume.basics.name }, { onConflict: "user_id", ignoreDuplicates: false });

  redirect("/profile");
}
