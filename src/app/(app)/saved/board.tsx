"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { Banknote, ExternalLink, GripVertical, MessagesSquare, X } from "lucide-react";
import { CompanyAvatar } from "@/components/ui";
import { removeSaved, updateStatus } from "./actions";
import { STATUSES } from "./statuses";

export type App = {
  id: string;
  status: string;
  updated_at: string;
  jobs: { title: string; company_name: string; location: string | null; url: string | null } | null;
};

// `drop` is the status a card gets when it's dragged into the column; the dropdown picks the exact stage.
const COLUMNS = [
  { id: "saved", label: "Saved", statuses: ["saved", "resume_ready"], drop: "saved", accent: "bg-[#c9d7ff]" },
  { id: "applied", label: "Applied", statuses: ["applied"], drop: "applied", accent: "bg-close" },
  { id: "interviewing", label: "Interviewing", statuses: ["screening", "technical_interview", "home_assignment", "final_interview"], drop: "screening", accent: "bg-[#e3d2ff]" },
  { id: "offer", label: "Offer", statuses: ["offer", "hired"], drop: "offer", accent: "bg-have" },
  { id: "closed", label: "Closed", statuses: ["rejected", "ghosted", "withdrew"], drop: "rejected", accent: "bg-line" },
];

type Change = { type: "status"; id: string; status: string } | { type: "remove"; id: string };

function ago(iso: string): string {
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 36e5);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

/** Kanban of saved jobs. Changes apply on screen instantly; the server saves in the background. */
export function SavedBoard({ apps }: { apps: App[] }) {
  const [, start] = useTransition();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [items, apply] = useOptimistic(apps, (state: App[], c: Change) =>
    c.type === "remove"
      ? state.filter((a) => a.id !== c.id)
      : state.map((a) => (a.id === c.id ? { ...a, status: c.status, updated_at: new Date().toISOString() } : a)),
  );

  function setStatus(id: string, status: string) {
    start(async () => {
      apply({ type: "status", id, status });
      const fd = new FormData();
      fd.set("id", id);
      fd.set("status", status);
      await updateStatus(fd);
    });
  }

  function remove(id: string) {
    start(async () => {
      apply({ type: "remove", id });
      const fd = new FormData();
      fd.set("id", id);
      await removeSaved(fd);
    });
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8">
      <div className="grid min-w-[960px] grid-cols-5 gap-3">
        {COLUMNS.map((col) => {
          const list = items.filter((a) => col.statuses.includes(a.status));
          return (
            <section
              key={col.id}
              aria-labelledby={`col-${col.id}`}
              onDragOver={(e) => {
                if (!dragging) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (over !== col.id) setOver(col.id);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || dragging;
                const card = items.find((x) => x.id === id);
                if (card && !col.statuses.includes(card.status)) setStatus(card.id, col.drop);
                setOver(null);
                setDragging(null);
              }}
              className={`flex flex-col rounded-2xl p-2.5 transition-colors ${over === col.id ? "bg-brand-soft ring-2 ring-brand/40" : "bg-[#eceff5]"}`}
            >
              <h2 id={`col-${col.id}`} className="flex items-center gap-2 px-1.5 pb-2.5 pt-1 text-sm font-bold">
                <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${col.accent}`} />
                {col.label}
                <span className="ms-auto rounded-full bg-paper px-2 text-xs font-semibold text-ink-soft">{list.length}</span>
              </h2>
              <ul className="flex flex-1 flex-col gap-2">
                {list.map((a) => (
                  <li
                    key={a.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", a.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDragging(a.id);
                    }}
                    onDragEnd={() => {
                      setDragging(null);
                      setOver(null);
                    }}
                    className={`cursor-grab rounded-xl border border-line bg-paper p-3 active:cursor-grabbing ${dragging === a.id ? "opacity-40" : ""}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <GripVertical size={14} className="mt-2.5 -ms-1 shrink-0 text-ink-soft/50" aria-hidden />
                      <CompanyAvatar name={a.jobs?.company_name ?? "?"} size="sm" />
                      <div className="min-w-0 flex-1">
                        <Link href={`/saved/${a.id}`} className="font-semibold leading-snug hover:text-brand" dir="auto">
                          {a.jobs?.title}
                        </Link>
                        <p className="truncate text-sm text-ink-soft" dir="auto">
                          {a.jobs?.company_name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(a.id)}
                        aria-label="Remove from saved"
                        title="Remove"
                        className="rounded p-1 text-ink-soft hover:bg-wash hover:text-ink"
                      >
                        <X size={14} aria-hidden />
                      </button>
                    </div>
                    <select
                      value={a.status}
                      onChange={(e) => setStatus(a.id, e.target.value)}
                      aria-label="Status"
                      className="input mt-3 w-full py-1.5 text-sm"
                    >
                      {STATUSES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    {col.id === "interviewing" ? (
                      <Link href={`/saved/${a.id}`} className="btn mt-2 w-full py-1.5 text-sm">
                        <MessagesSquare size={14} aria-hidden /> Interview prep
                      </Link>
                    ) : col.id === "applied" || col.id === "offer" ? (
                      <Link href={`/saved/${a.id}`} className="btn-quiet mt-2 w-full py-1.5 text-sm">
                        <Banknote size={14} aria-hidden /> Salary range
                      </Link>
                    ) : null}
                    <div className="mt-2 flex items-center justify-between text-xs text-ink-soft">
                      <span>Updated {ago(a.updated_at)}</span>
                      {a.jobs?.url && (
                        <a href={a.jobs.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-ink">
                          Posting <ExternalLink size={12} aria-hidden />
                        </a>
                      )}
                    </div>
                  </li>
                ))}
                {!list.length && <li className="rounded-lg border border-dashed border-[#cfd6e1] px-3 py-6 text-center text-xs text-ink-soft">Nothing here yet</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
