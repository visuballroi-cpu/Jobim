"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { emptyDoc, toDoc } from "@/lib/resume/doc";
import { listResumes } from "@/lib/resume/store";

const field = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);

/** A new version: blank, or a copy of one the user already has. */
export async function createResume(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  if (!user) redirect("/login");
  const name = field(formData, "name", 80) || "New resume";
  const targetRole = field(formData, "targetRole", 120);
  const from = String(formData.get("from") ?? "blank");

  const all = await listResumes(supabase);
  const source = all.find((r) => r.id === from);
  const doc = source ? structuredClone(source.doc) : emptyDoc();
  if (!source) doc.basics.email = user.email ?? "";
  doc.meta = { name, targetRole, primary: all.length === 0 };

  const { data, error } = await supabase
    .from("resumes")
    .insert({ user_id: user.id, kind: "master", language: "en", data: doc, template: doc.design.template })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Couldn't create the resume");
  revalidatePath("/resume");
  redirect(source ? `/resume?id=${data.id}` : `/resume/edit?id=${data.id}`);
}

/** Rename, or change the role this version is aimed at. */
export async function updateResumeMeta(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data: row } = await supabase.from("resumes").select("data").eq("id", id).maybeSingle();
  if (!row) return;
  const doc = toDoc(row.data);
  doc.meta = { ...doc.meta, name: field(formData, "name", 80) || doc.meta.name, targetRole: field(formData, "targetRole", 120) };
  await supabase.from("resumes").update({ data: doc }).eq("id", id);
  revalidatePath("/resume");
}

/** The main resume is the one Jobim uses for matching and the dashboard. */
export async function setPrimary(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const all = await listResumes(supabase);
  await Promise.all(
    all.map((r) => {
      const primary = r.id === id;
      if (r.doc.meta.primary === primary) return null;
      return supabase.from("resumes").update({ data: { ...r.doc, meta: { ...r.doc.meta, primary } } }).eq("id", r.id);
    }),
  );
  revalidatePath("/resume");
  revalidatePath("/dashboard");
}

export async function deleteResume(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("resumes").delete().eq("id", id);
  revalidatePath("/resume");
  redirect("/resume");
}
