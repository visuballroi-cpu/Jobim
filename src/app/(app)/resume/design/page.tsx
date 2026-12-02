import Link from "next/link";
import { FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { toDoc } from "@/lib/resume/doc";
import { resumeFontVars } from "@/lib/resume/fonts";
import { EmptyState, PageHeader } from "@/components/ui";
import { DesignPicker } from "./design-picker";

// Per-user page: always rendered on request.
export const instant = false;

export default async function DesignPage() {
  const supabase = await createClient();
  const { data: master } = await supabase.from("resumes").select("data").eq("kind", "master").order("created_at", { ascending: false }).limit(1).maybeSingle();

  if (!master) {
    return (
      <div className="space-y-6">
        <PageHeader title="Choose a design" />
        <EmptyState
          icon={<FileText size={22} aria-hidden />}
          title="Fill in your resume first"
          body="Once your details are in, you can pick a template and a color and download a PDF."
          actions={
            <Link href="/resume/edit" className="btn">
              Build my resume
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Choose a design" description="Same content, six layouts. The preview updates as you choose." />
      <DesignPicker doc={toDoc(master.data)} fontVars={resumeFontVars} />
    </div>
  );
}
