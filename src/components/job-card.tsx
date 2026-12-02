import { Bookmark, BookmarkCheck, Clock, ExternalLink, Globe, MapPin } from "lucide-react";
import { CompanyAvatar, ScoreRing } from "@/components/ui";
import { timeAgo, type FeedRow } from "@/lib/jobs/feed";
import { saveJob } from "@/app/(app)/jobs/actions";

const SOURCE_LABEL: Record<string, string> = { linkedin: "LinkedIn", drushim: "Drushim", manual: "Added by you" };
const MODE_LABEL: Record<string, string> = { onsite: "Onsite", hybrid: "Hybrid", remote: "Remote" };
const MAX_CHIPS = 8;

export function JobCard({ row, saved, compact = false }: { row: FeedRow; saved: boolean; compact?: boolean }) {
  const { job, match } = row;
  const chips = match.marks.slice(0, MAX_CHIPS);
  const more = match.marks.length - chips.length;
  const have = match.marks.filter((m) => m.mark === "have").length;

  return (
    <article className="group rounded-xl border border-line bg-paper p-5 transition-shadow hover:shadow-[0_8px_24px_-12px_rgba(22,35,58,0.25)]">
      <div className="flex gap-4">
        <CompanyAvatar name={job.company_name} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-lg font-bold leading-snug" dir="auto">
                {job.title}
              </h3>
              <p className="text-ink-soft" dir="auto">
                {job.company_name}
              </p>
            </div>
            <ScoreRing score={match.score} size={compact ? 52 : 60} />
          </div>

          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
            {(job.location || job.work_mode === "remote") && (
              <span className="inline-flex items-center gap-1" dir="auto">
                <MapPin size={14} aria-hidden />
                {job.work_mode === "remote" ? "Remote" : job.location}
                {match.distanceKm !== null && job.work_mode !== "remote" && <span>({match.distanceKm} km)</span>}
              </span>
            )}
            {job.work_mode && job.work_mode !== "remote" && <span>{MODE_LABEL[job.work_mode]}</span>}
            <span className="inline-flex items-center gap-1">
              <Clock size={14} aria-hidden />
              {timeAgo(job.posted_at ?? job.created_at)}
            </span>
            {!compact && (
              <span className="inline-flex items-center gap-1">
                <Globe size={14} aria-hidden />
                {job.language === "he" ? "Hebrew" : "English"}, via {SOURCE_LABEL[job.source] ?? job.source}
              </span>
            )}
          </p>

          {!compact && (
            <div className="mt-4">
              {chips.length > 0 ? (
                <>
                  <p className="mb-1.5 text-xs font-semibold text-ink-soft">
                    You have {have} of {match.marks.length} skills this job mentions
                  </p>
                  <ul className="flex flex-wrap gap-x-1.5 gap-y-2 text-sm" aria-label="Requirements">
                    {chips.map((m) => (
                      <li key={m.name} title={m.mark === "have" ? "You have it" : m.mark === "close" ? m.note : "Missing"}>
                        <span className={`chip-${m.mark}`}>{m.name}</span>
                      </li>
                    ))}
                    {more > 0 && <li className="px-1 py-0.5 text-ink-soft">+{more} more</li>}
                  </ul>
                </>
              ) : (
                <p className="text-sm text-ink-soft">No specific tools recognized in this posting.</p>
              )}
              {match.capped && <p className="mt-2 text-xs text-ink-soft">Score capped: this role asks for several more years than you have.</p>}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {saved ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-have/50 px-3 py-1.5 text-sm font-semibold">
                <BookmarkCheck size={16} aria-hidden /> Saved
              </span>
            ) : (
              <form action={saveJob}>
                <input type="hidden" name="jobId" value={job.id} />
                <button className="btn py-1.5">
                  <Bookmark size={16} aria-hidden /> Save
                </button>
              </form>
            )}
            {job.url && (
              <a href={job.url} target="_blank" rel="noreferrer" className="btn-quiet py-1.5">
                View posting <ExternalLink size={14} aria-hidden />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
