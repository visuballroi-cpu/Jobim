"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, CopyPlus, Download, Pencil, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { PAGE_H, PAGE_W, ResumePage, TEMPLATES } from "@/components/resume-templates";
import { COLORS, type ResumeDoc } from "@/lib/resume/doc";
import { saveDesign, saveDesignAs } from "../edit/actions";

/** Renders a real-size page scaled down to `width`. */
function Scaled({ width, children }: { width: number; children: React.ReactNode }) {
  const scale = width / PAGE_W;
  return (
    <div style={{ width, height: PAGE_H * scale }} className="overflow-hidden">
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: PAGE_W }}>{children}</div>
    </div>
  );
}

export function DesignPicker({ doc, fontVars, id, name }: { doc: ResumeDoc; fontVars: string; id: string; name: string }) {
  const router = useRouter();
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [asNew, setAsNew] = useState(false);
  const [newName, setNewName] = useState(`${name} (design)`);
  const [template, setTemplate] = useState(doc.design.template);
  const [color, setColor] = useState(doc.design.color);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const previewBox = useRef<HTMLDivElement>(null);
  const [previewW, setPreviewW] = useState(560);

  useEffect(() => {
    const el = previewBox.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setPreviewW(Math.min(PAGE_W, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function save() {
    start(async () => {
      const res = await saveDesign(id, template, color);
      if (res.error) return setError(res.error);
      setSavedNote(`Saved to ${name}.`);
    });
  }

  function saveAs() {
    start(async () => {
      const res = await saveDesignAs(id, newName, template, color);
      if (res.error || !res.id) return setError(res.error ?? "Couldn't save.");
      router.push(`/resume?id=${res.id}`);
    });
  }

  function download() {
    start(async () => {
      const res = await saveDesign(id, template, color);
      if (res.error) return setError(res.error);
      window.open(`/print/resume?id=${id}&t=${encodeURIComponent(template)}&c=${encodeURIComponent(color)}`, "_blank");
    });
  }

  return (
    <div className={`grid gap-6 lg:grid-cols-[300px_1fr] ${fontVars}`}>
      <div className="space-y-6">
        <section className="space-y-3">
          <h2 className="font-bold">Template</h2>
          <ul className="grid grid-cols-2 gap-3">
            {TEMPLATES.map((t) => {
              const active = t.id === template;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => setTemplate(t.id)}
                    aria-pressed={active}
                    className={`group w-full rounded-lg border-2 bg-paper p-1.5 text-left transition-colors ${active ? "border-brand" : "border-transparent hover:border-line"}`}
                  >
                    <div className="pointer-events-none rounded border border-line">
                      <Scaled width={124}>
                        <ResumePage doc={doc} template={t.id} color={color} />
                      </Scaled>
                    </div>
                    <p className="mt-1.5 flex items-center gap-1 px-0.5 text-sm font-semibold">
                      {active && <Check size={14} aria-hidden />}
                      {t.name}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-ink-soft">{TEMPLATES.find((t) => t.id === template)?.description}</p>
        </section>

        <section className="space-y-3">
          <h2 className="font-bold">Color</h2>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setColor(c.id)}
                aria-label={c.name}
                aria-pressed={color === c.id}
                title={c.name}
                className={`flex h-9 w-9 items-center justify-center rounded-full ring-offset-2 ${color === c.id ? "ring-2 ring-brand" : ""}`}
                style={{ background: c.id }}
              >
                {color === c.id && <Check size={16} className="text-white" aria-hidden />}
              </button>
            ))}
          </div>
        </section>

        <div className="space-y-2">
          <button type="button" className="btn w-full" onClick={download} disabled={pending}>
            <Download size={16} aria-hidden /> {pending ? "Preparing…" : "Download PDF"}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-quiet" onClick={save} disabled={pending}>
              <Save size={16} aria-hidden /> Save
            </button>
            <button type="button" className="btn-quiet" onClick={() => setAsNew((v) => !v)} aria-expanded={asNew} disabled={pending}>
              <CopyPlus size={16} aria-hidden /> Save as new…
            </button>
          </div>
          {asNew && (
            <div className="space-y-2 rounded-xl border border-line p-3">
              <label className="label" htmlFor="design-as-name">
                Name for the new version
              </label>
              <input id="design-as-name" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={80} className="input" />
              <button type="button" className="btn w-full" onClick={saveAs} disabled={pending || !newName.trim()}>
                <CopyPlus size={16} aria-hidden /> Save to My resume
              </button>
            </div>
          )}
          {savedNote && <p className="rounded-md bg-have/50 px-3 py-2 text-sm">{savedNote}</p>}
          <Link href={`/resume/edit?id=${id}`} className="btn-quiet w-full">
            <Pencil size={16} aria-hidden /> Edit content
          </Link>
          {error && <p className="rounded-md bg-miss/50 px-3 py-2 text-sm">{error}</p>}
          <p className="text-xs text-ink-soft">
            The PDF opens in a new tab with your browser&apos;s print window. Choose &quot;Save as PDF&quot; as the destination.
          </p>
        </div>
      </div>

      <div ref={previewBox} className="min-w-0">
        <div className="mx-auto w-fit rounded-md shadow-[0_2px_4px_rgba(22,35,58,0.08),0_24px_48px_-16px_rgba(22,35,58,0.25)]">
          <Scaled width={previewW}>
            <ResumePage doc={doc} template={template} color={color} />
          </Scaled>
        </div>
      </div>
    </div>
  );
}
