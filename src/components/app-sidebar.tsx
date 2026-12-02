"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Briefcase, FileText, Home, Settings, type LucideIcon } from "lucide-react";

const NAV: { href: string; label: string; short: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Home", short: "Home", icon: Home },
  { href: "/jobs", label: "Jobs", short: "Jobs", icon: Briefcase },
  { href: "/saved", label: "Saved jobs", short: "Saved", icon: Bookmark },
  { href: "/resume", label: "My resume", short: "Resume", icon: FileText },
  { href: "/account", label: "My account", short: "Account", icon: Settings },
];

export function AppNav({ variant }: { variant: "side" | "bar" }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className={variant === "side" ? "flex flex-col gap-1" : "flex justify-around"}>
      {NAV.map(({ href, label, short, icon: Icon }) => {
        const active = path === href || path.startsWith(`${href}/`);
        if (variant === "bar") {
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? "text-brand" : "text-ink-soft"}`}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 1.8} aria-hidden />
              {short}
            </Link>
          );
        }
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors ${
              active ? "bg-brand-soft font-semibold text-brand" : "text-ink-soft hover:bg-wash hover:text-ink"
            }`}
          >
            <Icon size={18} strokeWidth={2} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
