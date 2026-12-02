"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { STATUSES } from "./statuses";

export async function updateStatus(formData: FormData) {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  const id = String(formData.get("id"));
  const to = String(formData.get("status"));
  if (!user || !STATUSES.some((s) => s.id === to)) return;

  const { data: app } = await supabase.from("applications").select("status, applied_at").eq("id", id).single();
  if (!app || app.status === to) return;
  await supabase
    .from("applications")
    .update({
      status: to,
      updated_at: new Date().toISOString(),
      applied_at: to === "applied" && !app.applied_at ? new Date().toISOString() : app.applied_at,
    })
    .eq("id", id);
  await supabase.from("status_events").insert({ user_id: user.id, application_id: id, from_status: app.status, to_status: to });
  revalidatePath("/saved");
}

export async function removeSaved(formData: FormData) {
  const supabase = await createClient();
  await supabase.from("applications").delete().eq("id", String(formData.get("id")));
  revalidatePath("/saved");
}
