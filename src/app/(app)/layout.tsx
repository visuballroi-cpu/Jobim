import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { LogOut } from "lucide-react";
import { AppNav } from "@/components/app-sidebar";
import { Logo } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { SubmitButton } from "@/components/submit-button";

async function UserBlock() {
  await connection(); // the session check reads the clock, so it must run at request time
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = (data?.claims?.email as string | undefined) ?? "";
  return (
    <div className="flex items-center gap-3 border-t border-line pt-4">
      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-bold uppercase text-brand">
        {email[0] ?? "?"}
      </span>
      <Link href="/account" className="min-w-0 flex-1 truncate text-sm text-ink-soft hover:text-ink" title={email}>
        {email}
      </Link>
      <form action="/auth/signout" method="post">
        <SubmitButton ariaLabel="Log out" pendingText="" className="rounded-md p-2 text-ink-soft hover:bg-wash hover:text-ink">
          <LogOut size={18} aria-hidden />
        </SubmitButton>
      </form>
    </div>
  );
}

// Signed-in shell: fixed sidebar on desktop, top bar + bottom tab bar on mobile.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen bg-wash">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-paper px-4 py-6 md:flex">
        <Link href="/dashboard" className="px-3" aria-label="Jobim home">
          <Logo />
        </Link>
        <div className="mt-8 flex-1">
          <AppNav variant="side" />
        </div>
        <Suspense fallback={null}>
          <UserBlock />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-line bg-paper px-4 md:hidden">
          <Link href="/dashboard" aria-label="Jobim home">
            <Logo className="text-xl" />
          </Link>
          <form action="/auth/signout" method="post">
            <SubmitButton ariaLabel="Log out" pendingText="" className="rounded-md p-2 text-ink-soft">
              <LogOut size={18} aria-hidden />
            </SubmitButton>
          </form>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:px-8 md:pb-12 md:pt-10">{children}</main>
        <div className="fixed inset-x-0 bottom-0 border-t border-line bg-paper md:hidden">
          <AppNav variant="bar" />
        </div>
      </div>
    </div>
  );
}
