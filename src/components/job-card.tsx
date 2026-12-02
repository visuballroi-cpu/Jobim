import Link from "next/link";
import { Clock, ExternalLink, Globe, MapPin, Wand2 } from "lucide-react";
import { SaveJobButton } from "@/components/save-job-button";
import { CompanyAvatar, ScoreRing } from "@/components/ui";
import { timeAgo, type FeedRow } from "@/lib/jobs/feed";

const SOURCE_LABEL: Record<string, string> = { linkedin: "LinkedIn", drushim: "Drushim", alljobs: "AllJobs", jobmaster: "JobMaster", manual: "Added by you" };
const MODE_LABEL: Record<string, string> = { onsite: "Onsite", hybrid: "Hybrid", remote: "Remote" };
const MAX_CHIPS = 8;

export function JobCard({ row, saved, compact = false, resumeId }: { row: FeedRow; saved: boolean; compact?: boolean; resumeId?: string }) {
  const { job, match } = row;
  const chips = match.marks.slice(0, MAX_CHIPS);
  const more = match.marks.length - chips.length;
  const have = match.marks.filter((m) => m.mark === "have").length;

  const place = job.work_mode === "remote" ? "Remote" : job.location;
  const detail = `/jobs/${job.id}${resumeId ? `?r=${resumeId}` : ""}`;

  return (
    <article className="rounded-2xl border border-line bg-paper transition-colors hover:border-brand/30">
      <div className="flex items-start gap-4 p-5 pb-4">
        <CompanyAvatar name={job.company_name} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-semibold leading-snug" dir="auto">
            <Link href={detail} className="hover:text-brand">
              {job.title}
            </Link>
          </h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-ink-soft">
            <span className="font-medium text-ink" dir="auto">
              {job.company_name}
            </span>
            {place && (
              <span className="inline-flex items-center gap-1" dir="auto">
                <MapPin size={13} aria-hidden />
                {match.distanceKm !== null && job.work_mode !== "remote" ? `${place}, ${match.distanceKm} km` : place}
              </span>
            )}
            {job.work_mode && job.work_mode !== "remote" && <span>{MODE_LABEL[job.work_mode]}</span>}
            <span className="inline-flex items-center gap-1">
              <Clock size={13} aria-hidden />
              {timeAgo(job.posted_at ?? job.created_at)}
            </span>
          </p>

          {!compact && chips.length > 0 && (
            <ul className="mt-3 flex flex-wrap items-center gap-1.5" aria-label={`You have ${have} of ${match.marks.length} skills this job mentions`}>
              {chips.map((m) => (
                <li key={m.name} title={m.mark === "have" ? "Your resume shows it" : m.note ?? "Missing"}>
                  <span className={`chip-${m.mark}`}>{m.name}</span>
                </li>
              ))}
              {more > 0 && <li className="px-1 text-sm text-ink-soft">+{more} more</li>}
            </ul>
          )}
          {!compact && match.capped && <p className="mt-2 text-sm text-ink-soft">Score capped: this role asks for several more years than you have.</p>}
        </div>
        <Link href={detail} className="flex shrink-0 flex-col items-center gap-1 rounded-xl p-1 hover:bg-wash" aria-label={`${match.score}% match. See the details`}>
          <ScoreRing score={match.score} size={compact ? 50 : 56} />
          {match.potential > match.score && (
            <span className="whitespace-nowrap rounded-full bg-have/60 px-2 py-0.5 text-xs font-semibold" title="Potential: what this resume can reach by showing skills you've confirmed you have">
              up to {match.potential}%
            </span>
          )}
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
        <span className="inline-flex items-center gap-1.5 text-sm text-ink-soft">
          <Globe size={13} aria-hidden />
          {!compact && chips.length > 0 ? `${have} of ${match.marks.length} skills match. ` : ""}
          {job.language === "he" ? "Hebrew" : "English"} posting, via {SOURCE_LABEL[job.source] ?? job.source}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/resume/tailor?job=${job.id}${resumeId ? `&from=${resumeId}` : ""}`} className="btn-quiet px-3 py-1.5">
            <Wand2 size={14} aria-hidden /> Tailor resume
          </Link>
          {job.url && (
            <a href={job.url} target="_blank" rel="noreferrer" className="btn-quiet px-3 py-1.5">
              View posting <ExternalLink size={14} aria-hidden />
            </a>
          )}
          <SaveJobButton jobId={job.id} saved={saved} />
        </div>
      </div>
    </article>
  );
}
