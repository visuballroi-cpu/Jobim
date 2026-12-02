import type { ReactNode } from "react";

/** Shared visual building blocks for the app. */

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display text-2xl font-extrabold tracking-tight ${className}`}>
      jobim<span className="mark-have ms-0.5">.</span>
    </span>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold">{title}</h1>
        {description && <p className="mt-1 text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const AVATAR_TINTS = ["bg-have", "bg-close", "bg-miss", "bg-[#c9d7ff]", "bg-[#e3d2ff]", "bg-[#bfe8ef]"];

/** Company initials on a stable tint, so the same company always looks the same. */
export function CompanyAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, "").trim().split(/\s+/);
  const initials = (words[0]?.[0] ?? "?") + (words[1]?.[0] ?? "");
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const dims = size === "sm" ? "h-9 w-9 text-xs" : "h-12 w-12 text-sm";
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-lg font-display font-bold uppercase text-ink ${dims} ${AVATAR_TINTS[h % AVATAR_TINTS.length]}`}>
      {initials}
    </span>
  );
}

/** Match score as a ring. Color follows the highlighter language: green strong, yellow partial, pink weak. */
export function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? "#2fbf71" : score >= 50 ? "#f2c200" : "#f06a7a";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${score}% match`}>
      <svg viewBox="0 0 64 64" width={size} height={size} className="-rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#e8ecf2" strokeWidth="6" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-base font-extrabold">{score}%</span>
    </div>
  );
}

export function EmptyState({ icon, title, body, actions }: { icon: ReactNode; title: string; body: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-paper px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-wash text-ink">{icon}</span>
      <p className="mt-4 text-lg font-bold">{title}</p>
      <p className="mt-1 max-w-md text-ink-soft">{body}</p>
      {actions && <div className="mt-5 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}
