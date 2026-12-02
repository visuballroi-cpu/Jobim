import type { ReactNode } from "react";

/** Shared visual building blocks for the app. */

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[22px] font-bold tracking-tight ${className}`}>
      <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-[15px] font-bold text-white">j</span>
      jobim
    </span>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] font-bold sm:text-[32px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-base text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const AVATAR_TINTS = ["bg-[#e4f6ec]", "bg-[#fff4cc]", "bg-[#ffe4e8]", "bg-[#e3e9ff]", "bg-[#efe6ff]", "bg-[#dff3f6]"];

/** Company initials on a stable tint, so the same company always looks the same. */
export function CompanyAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, "").trim().split(/\s+/);
  const initials = (words[0]?.[0] ?? "?") + (words[1]?.[0] ?? "");
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const dims = size === "sm" ? "h-9 w-9 text-xs" : "h-12 w-12 text-sm";
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-xl font-bold uppercase text-ink ${dims} ${AVATAR_TINTS[h % AVATAR_TINTS.length]}`}>
      {initials}
    </span>
  );
}

/** Match score as a ring. Color follows the highlighter language: green strong, yellow partial, pink weak. */
export function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? "#1f9d5c" : score >= 50 ? "#e0a800" : "#e5566a";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${score}% match`}>
      <svg viewBox="0 0 64 64" width={size} height={size} className="-rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#edf0f5" strokeWidth="5" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[15px] font-bold">{score}%</span>
    </div>
  );
}

export function EmptyState({ icon, title, body, actions }: { icon: ReactNode; title: string; body: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-line bg-paper px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">{icon}</span>
      <p className="mt-4 text-lg font-bold">{title}</p>
      <p className="mt-1 max-w-md text-ink-soft">{body}</p>
      {actions && <div className="mt-5 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}
