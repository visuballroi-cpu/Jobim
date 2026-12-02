import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { emptyDoc, toDoc } from "@/lib/resume/doc";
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

export default async function EditResumePage() {
  const supabase = await createClient();
  const [{ data: master }, user] = await Promise.all([
    supabase.from("resumes").select("data").eq("kind", "master").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    currentUser(supabase),
  ]);
  const doc = master ? toDoc(master.data) : emptyDoc();
  if (!master && user?.email) doc.basics.email = user.email;
  const suggestions = [...new Set([...TERMS.map((t) => t.name), ...SOFT_SKILLS])].sort((a, b) => a.localeCompare(b));

  return (
    <div className="space-y-6">
      <PageHeader
        title={master ? "Edit your resume" : "Build your resume"}
        description="Fill in each section. Everything you write here is yours: Jobim only lays it out, and never adds anything."
      />
      <ResumeBuilder initial={doc} suggestions={suggestions} />
    </div>
  );
}
