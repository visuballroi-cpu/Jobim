import Link from "next/link";
import { Suspense } from "react";
import { HeaderNav } from "@/components/header-nav";
import { Logo } from "@/components/ui";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" aria-label="Jobim home">
            <Logo />
          </Link>
          <Suspense fallback={<div className="h-10" />}>
            <HeaderNav />
          </Suspense>
        </div>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
