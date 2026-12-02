import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadResume, pickId } from "@/lib/resume/store";
import { ReviewClient } from "./review-client";

// Per-user page: always rendered on request.
export const instant = false;

export default async function ReviewPage({ searchParams }: PageProps<"/resume/review">) {
  const supabase = await createClient();
  const { current } = await loadResume(supabase, pickId((await searchParams).id));
  if (!current) redirect("/resume");
  return <ReviewClient resumeId={current.id} name={current.name} targetRole={current.targetRole} />;
}
