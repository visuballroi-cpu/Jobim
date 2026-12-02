import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { emptyDoc } from "@/lib/resume/doc";
import { loadResume, pickId } from "@/lib/resume/store";
import { TERMS } from "@/lib/match/terms";
import { PageHeader } from "@/components/ui";
import { ResumeBuilder } from "./builder";

// Per-user page: always rendered on request.
export const instant = false;

const SOFT_SKILLS = [
  "Team Leadership", "Stakeholder Management", "Project Management", "Customer Success", "Technical Support",
  "Root Cause Analysis", "Problem Solving", "Communication", "Mentoring", "Process Improvement",
  "Prompt Engineering", "AI Fine-Tuning & Evaluation", "Mobile Testing", "Manual Testing", "API Testing",
  "System Logs Analysis", "Postman", "New Relic", "Jupyter Notebook", "PyCharm", "Zendesk", "Salesforce",
  "HubSpot", "Google Analytics", "UX Research", "Data Analysis", "Budgeting", "Negotiation", "Sales",
];

export default async function EditResumePage({ searchParams }: PageProps<"/resume/edit">) {
  const id = pickId((await searchParams).id);
  const supabase = await createClient();
  const [{ current: master }, user] = await Promise.all([loadResume(supabase, id), currentUser(supabase)]);
  const doc = master ? master.doc : emptyDoc();
  if (!master && user?.email) doc.basics.email = user.email;
  const suggestions = [...new Set([...TERMS.map((t) => t.name), ...SOFT_SKILLS])].sort((a, b) => a.localeCompare(b));

  return (
    <div className="space-y-6">
      <PageHeader
        title={master ? `Edit: ${master.name}` : "Build your resume"}
        description="Fill in each section. Everything you write here is yours: Jobim only lays it out, and never adds anything."
      />
      <ResumeBuilder initial={doc} suggestions={suggestions} id={master?.id ?? null} />
    </div>
  );
}
