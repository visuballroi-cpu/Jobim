"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";

const LEVELS = new Set(["familiar", "working", "expert"]);
const KINDS = new Set(["skill", "tool", "experience", "education", "certification", "language", "achievement", "project"]);

/** Saves the user's review of extracted facts. Only the user can verify, change a level, or delete. */
export async function saveFacts(formData: FormData) {
  const supabase = await createClient();
  const ids = formData.getAll("id").map(String);
  for (const id of ids) {
    if (formData.get(`delete:${id}`)) {
      await supabase.from("facts").delete().eq("id", id);
      continue;
    }
    const level = String(formData.get(`level:${id}`) ?? "");
    await supabase
      .from("facts")
      .update({ verified: formData.get(`verified:${id}`) === "on", level: LEVELS.has(level) ? level : null })
      .eq("id", id);
  }
  revalidatePath("/resume");
}

/** A fact the user adds by hand is verified by definition — it comes from them, not the AI. */
export async function addFact(formData: FormData) {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  const label = String(formData.get("label") ?? "").trim();
  const kind = String(formData.get("kind") ?? "skill");
  const level = String(formData.get("level") ?? "");
  if (!user || !label || !KINDS.has(kind)) return;
  await supabase.from("facts").insert({
    user_id: user.id,
    kind,
    label,
    level: LEVELS.has(level) ? level : null,
    source: "user",
    verified: true,
  });
  revalidatePath("/resume");
}
