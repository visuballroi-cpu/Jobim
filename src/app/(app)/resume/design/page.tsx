import Link from "next/link";
import { FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { loadResume, pickId } from "@/lib/resume/store";
import { resumeFontVars } from "@/lib/resume/fonts";
import { EmptyState, PageHeader } from "@/components/ui";
import { DesignPicker } from "./design-picker";

// Per-user page: always rendered on request.
export const instant = false;

export default async function DesignPage({ searchParams }: PageProps<"/resume/design">) {
  const id = pickId((await searchParams).id);
  const supabase = await createClient();
  const { current: master } = await loadResume(supabase, id);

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
      <PageHeader title={`Choose a design: ${master.name}`} description="Same content, six layouts. The preview updates as you choose." />
      <DesignPicker doc={master.doc} fontVars={resumeFontVars} id={master.id} name={master.name} />
    </div>
  );
}
