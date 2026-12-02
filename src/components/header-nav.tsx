import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";

export async function HeaderNav() {
  const supabase = await createClient();
  const user = await currentUser(supabase);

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
    <nav className="flex items-center gap-3 text-sm">
      <Link href="/account" className="hidden text-ink-soft hover:text-ink sm:inline">
        {user.email}
      </Link>
      <form action="/auth/signout" method="post">
        <button className="btn-quiet py-1.5">Log out</button>
      </form>
    </nav>
  );
}
