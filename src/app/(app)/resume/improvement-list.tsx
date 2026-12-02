"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { Check, CopyPlus, Loader2, MessageSquareText, Save, Sparkles, X } from "lucide-react";
import { ManualAiStep } from "@/components/manual-ai-step";
import { applyEdit, applyMany, dismissItem, saveAsNew, importRewrites, rewriteWithNotes, type NotesState } from "./review-actions";

export type Item = {
  id: string;
  label: string;
  labelCls: string;
  title: string;
  problem: string;
  original: string;
  suggestion: string;
  /** Text advice when there's no ready-made rewrite (older reviews). */
  advice?: string;
};

const hasPlaceholder = (s: string) => /\[[^\]]+\]/.test(s);

function ItemCard({
  item,
  resumeId,
  note,
  onNote,
  onText,
  onAutoFix,
  onRewriteOne,
  fixing,
}: {
  item: Item;
  resumeId: string;
  note: string;
  onNote: (v: string) => void;
  onText: (v: string) => void;
  onAutoFix: () => void;
  onRewriteOne: () => void;
  fixing: boolean;
}) {
  const [text, setText] = useState(item.suggestion);
  const [state, action, pending] = useActionState(applyEdit, {});
  const [noteOpen, setNoteOpen] = useState(Boolean(note));
  const placeholders = text.match(/\[[^\]]+\]/g) ?? [];
  const canApply = Boolean(item.original && text.trim());

  return (
    <li className="rounded-xl border border-line p-4 sm:p-5">
      <form action={action} className="space-y-3">
        <input type="hidden" name="id" value={item.id} />
        <input type="hidden" name="resumeId" value={resumeId} />
        <input type="hidden" name="original" value={item.original} />
        <div className="text-sm">
          <span className={`me-2 rounded px-2 py-0.5 text-xs font-semibold ${item.labelCls}`}>{item.label}</span>
          <b>{item.title}</b>
          {item.problem && <p className="mt-1 text-ink-soft">{item.problem}</p>}
        </div>

        {item.original && (
          <div>
            <p className="label">Now</p>
            <p className="text-sm text-ink-soft line-through decoration-miss decoration-2">{item.original}</p>
          </div>
        )}

        {item.suggestion ? (
          <div>
            <label className="label" htmlFor={`text-${item.id}`}>
              Suggested
            </label>
            <textarea
              id={`text-${item.id}`}
              name="text"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                onText(e.target.value);
              }}
              rows={2}
              className="input bg-have/20 text-sm"
            />
          </div>
        ) : (
          item.advice && <p className="text-sm">Fix: {item.advice}</p>
        )}

        {placeholders.length > 0 && (
          <p className="rounded-md bg-close/50 px-3 py-2 text-sm">
            Replace {placeholders.join(", ")} with your real figure, or delete it. Jobim never fills these in for you.
          </p>
        )}

        {noteOpen ? (
          <div>
            <label className="label inline-flex items-center gap-1.5" htmlFor={`note-${item.id}`}>
              <MessageSquareText size={14} aria-hidden /> What do you want this to say?
            </label>
            <textarea
              id={`note-${item.id}`}
              value={note}
              onChange={(e) => onNote(e.target.value)}
              rows={2}
              autoFocus
              className="input text-sm"
              placeholder="e.g. I led a team of 4 and cut release time by 30%. Keep it short."
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" onClick={onRewriteOne} disabled={!note.trim() || fixing} className="btn py-1.5">
                {fixing ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />}
                {fixing ? "Rewriting…" : "Rewrite this line"}
              </button>
              <span className="text-sm text-ink-soft">Jobim writes a new version from your note. You check it, then apply.</span>
            </div>
          </div>
        ) : null}

        {canApply && hasPlaceholder(text) && (
          <p className="text-sm text-ink-soft">To apply, replace the [blanks] in Suggested with your real details, or delete them.</p>
        )}

        {state.error && (
          <p role="alert" className="rounded-md bg-miss/50 px-3 py-2 text-sm">
            {state.error}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {canApply && (
            <button className="btn py-1.5" disabled={pending || hasPlaceholder(text)}>
              {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Check size={16} aria-hidden />}
              {pending ? "Applying…" : "Apply to my resume"}
            </button>
          )}
          {!item.suggestion && (
            <button type="button" onClick={onAutoFix} disabled={fixing} className="btn py-1.5">
              {fixing ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />}
              {fixing ? "Writing the fix…" : "Write the fix for me"}
            </button>
          )}
          {!noteOpen && (
            <button type="button" onClick={() => setNoteOpen(true)} className="btn-quiet py-1.5">
              <MessageSquareText size={16} aria-hidden /> Write it my way
            </button>
          )}
          <button formAction={dismissItem} className="inline-flex items-center gap-1.5 px-2 py-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
            <X size={16} aria-hidden /> {canApply ? "Keep mine" : "Dismiss"}
          </button>
        </div>
      </form>
    </li>
  );
}

/** Every flagged line with a ready fix, a note box, and one button to rewrite all noted lines at once. */
export function ImprovementList({ items, resumeId, resumeName }: { items: Item[]; resumeId: string; resumeName: string }) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [result, setResult] = useState<NotesState>({});
  const [pending, start] = useTransition();
  const noted = items.filter((i) => notes[i.id]?.trim());
  const [saving, startSave] = useTransition();
  const [saved, setSaved] = useState<{ applied: number; skipped: number; error?: string } | null>(null);
  const textOf = (i: Item) => texts[i.id] ?? i.suggestion;
  const ready = items.filter((i) => i.original && textOf(i).trim() && !hasPlaceholder(textOf(i)));
  const blocked = items.filter((i) => i.original && hasPlaceholder(textOf(i))).length;

  const [asNew, setAsNew] = useState(false);
  const [newName, setNewName] = useState(`${resumeName} (edited)`);
  const [asNewError, setAsNewError] = useState<string | null>(null);

  function saveCopy() {
    startSave(async () => {
      const r = await saveAsNew(resumeId, newName, ready.map((i) => ({ id: i.id, original: i.original, text: textOf(i) })));
      if (r?.error) setAsNewError(r.error);
    });
  }

  function saveAll() {
    startSave(async () => {
      setSaved(await applyMany(resumeId, ready.map((i) => ({ id: i.id, original: i.original, text: textOf(i) }))));
      setTexts({});
    });
  }

  const [fixingId, setFixingId] = useState<string | null>(null);
  function autoFix(item: Item) {
    setFixingId(item.id);
    start(async () => {
      const r = await rewriteWithNotes(resumeId, [
        { id: item.id, note: `Apply the reviewer's fix: ${item.advice ?? ""} Write the finished text, using only facts already in the resume.`, current: "" },
      ]);
      setResult(r);
      setFixingId(null);
    });
  }

  function rewriteOne(item: Item) {
    setFixingId(item.id);
    start(async () => {
      const r = await rewriteWithNotes(resumeId, [{ id: item.id, note: notes[item.id] ?? "", current: texts[item.id] ?? item.suggestion }]);
      setResult(r);
      if (r.done) setNotes((n) => ({ ...n, [item.id]: "" }));
      setFixingId(null);
    });
  }

  function rewrite() {
    start(async () => {
      const r = await rewriteWithNotes(resumeId, noted.map((i) => ({ id: i.id, note: notes[i.id], current: texts[i.id] ?? i.suggestion })));
      setResult(r);
      if (r.done) setNotes({});
    });
  }

  if (!items.length) {
    return (
      <p className="text-sm text-ink-soft">
        Nothing to improve right now.{" "}
        <Link href={`/resume/review?id=${resumeId}`} className="underline underline-offset-4">
          Get a fresh review
        </Link>{" "}
        after you edit your resume.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {items.map((item) => (
          <ItemCard
            key={`${item.id}:${item.original}:${item.suggestion}`}
            item={item}
            resumeId={resumeId}
            note={notes[item.id] ?? ""}
            onNote={(v) => setNotes((n) => ({ ...n, [item.id]: v }))}
            onText={(v) => setTexts((t) => ({ ...t, [item.id]: v }))}
            onAutoFix={() => autoFix(item)}
            onRewriteOne={() => rewriteOne(item)}
            fixing={pending && fixingId === item.id}
          />
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-wash p-4">
        <p className="text-sm text-ink-soft">
          {ready.length
            ? `Saves ${ready.length} suggestion${ready.length > 1 ? "s" : ""} to this resume, as they appear above.`
            : "No suggestions ready to save."}
          {blocked > 0 && ` ${blocked} with [blanks] stay here until you fill them in.`}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-quiet" disabled={!ready.length || saving} onClick={() => setAsNew((v) => !v)} aria-expanded={asNew}>
            <CopyPlus size={16} aria-hidden /> Save as new…
          </button>
          <button type="button" className="btn" disabled={!ready.length || saving} onClick={saveAll}>
            {saving && !asNew ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Save size={16} aria-hidden />}
            {saving && !asNew ? "Saving…" : "Save all to my resume"}
          </button>
        </div>
        {asNew && (
          <div className="w-full space-y-2 border-t border-line pt-3">
            <label className="label" htmlFor="save-as-name">
              Name for the new version
            </label>
            <div className="flex flex-wrap gap-2">
              <input id="save-as-name" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={80} className="input min-w-0 flex-1" />
              <button type="button" className="btn" disabled={saving || !newName.trim()} onClick={saveCopy}>
                {saving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <CopyPlus size={16} aria-hidden />}
                {saving ? "Saving and scoring…" : "Save as new resume"}
              </button>
            </div>
            <p className="text-sm text-ink-soft">Your current version stays as it is. The new one gets its own review and score.</p>
            {asNewError && <p className="rounded-md bg-miss/50 px-3 py-2 text-sm">{asNewError}</p>}
          </div>
        )}
        {saved && (
          <p role="status" className={`w-full rounded-md px-3 py-2 text-sm ${saved.error ? "bg-miss/50" : "bg-have/50"}`}>
            {saved.error ??
              `Saved ${saved.applied} change${saved.applied === 1 ? "" : "s"} to your resume.${saved.skipped ? ` ${saved.skipped} couldn't be matched to a line and stayed in the list.` : ""} Open Design & download to see it.`}
          </p>
        )}
      </div>

      {result.done && !noted.length && (
        <p role="status" className="rounded-xl bg-have/50 px-4 py-3 text-sm">
          Done. The new version is in the Suggested box of that item. Check it, then apply.
        </p>
      )}

      {(noted.length > 0 || result.error) && (
      <div className="sticky bottom-20 z-10 rounded-2xl border border-brand/20 bg-brand-soft p-4 md:bottom-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">
            {noted.length
              ? `${noted.length} line${noted.length > 1 ? "s" : ""} with your notes. Jobim rewrites them using only your resume and what you wrote.`
              : "Nothing to rewrite yet."}
          </p>
          <button type="button" className="btn" disabled={!noted.length || pending} onClick={rewrite}>
            {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />}
            {pending ? "Preparing…" : "Rewrite with my notes"}
          </button>
        </div>
        {result.error && <p className="mt-3 rounded-md bg-miss/50 px-3 py-2 text-sm">{result.error}</p>}
      </div>
      )}

      {result.manual && (
        <div className="card">
          <h3 className="mb-4 text-lg font-bold">Rewrite with your notes</h3>
          <ManualAiStep prompt={result.manual.prompt} action={importRewrites} hidden={{ resumeId }} submitLabel="Show the new versions" />
        </div>
      )}
    </div>
  );
}
