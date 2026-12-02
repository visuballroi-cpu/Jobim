import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export async function HeaderNav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <nav className="flex items-center gap-2">
        <Link href="/login" className="rounded-md px-3 py-2 text-sm font-semibold text-ink hover:bg-wash">
          Log in
        </Link>
        <Link href="/signup" className="btn">
          Sign up free
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-1 text-sm font-semibold">
      <Link href="/dashboard" className="rounded-md px-3 py-2 hover:bg-wash">
        Dashboard
      </Link>
      <Link href="/jobs" className="rounded-md px-3 py-2 hover:bg-wash">
        Jobs
      </Link>
      <Link href="/profile" className="rounded-md px-3 py-2 hover:bg-wash">
        Profile &amp; resume
      </Link>
      <form action="/auth/signout" method="post">
        <button className="rounded-md px-3 py-2 text-ink-soft hover:bg-wash hover:text-ink">Log out</button>
      </form>
    </nav>
  );
}
