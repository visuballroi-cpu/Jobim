import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { toDoc } from "@/lib/resume/doc";
import { resumeFontVars } from "@/lib/resume/fonts";
import { ResumePage, templateById } from "@/components/resume-templates";
import { PrintTrigger } from "./print-trigger";

// Per-user page: always rendered on request.
export const instant = false;

/** Bare resume page for printing to PDF (no app chrome). */
export default async function PrintResume({ searchParams }: PageProps<"/print/resume">) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: master } = await supabase.from("resumes").select("data").eq("kind", "master").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!master) redirect("/resume/edit");

  const doc = toDoc(master.data);
  const template = templateById(typeof sp.t === "string" ? sp.t : doc.design.template).id;
  const color = typeof sp.c === "string" && /^#[0-9a-f]{6}$/i.test(sp.c) ? sp.c : doc.design.color;
  const fileTitle = `${doc.basics.name || "Resume"} - Resume`;

  return (
    <div className={`${resumeFontVars} min-h-screen bg-[#e9edf3] print:bg-white`}>
      <title>{fileTitle}</title>
      <style>{`@page { size: A4; margin: 0; } @media print { html, body { background: #fff; } }`}</style>
      <PrintTrigger />
      <div className="mx-auto w-fit py-8 shadow-none print:py-0">
        <div className="shadow-[0_24px_48px_-16px_rgba(22,35,58,0.3)] print:shadow-none">
          <ResumePage doc={doc} template={template} color={color} />
        </div>
      </div>
    </div>
  );
}
