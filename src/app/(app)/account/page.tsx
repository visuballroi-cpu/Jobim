import { KeyRound, LogOut, Search, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/supabase/user";
import { PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ChangePassword } from "./change-password";
import { PreferencesForm } from "./preferences-form";

// Per-user page: always rendered on request.
export const instant = false;

export default async function AccountPage() {
  const supabase = await createClient();
  const [user, { data: profile }] = await Promise.all([currentUser(supabase), supabase.from("profiles").select("*").maybeSingle()]);

  return (
    <div className="space-y-8">
      <PageHeader title="My account" description="Your search preferences and account settings." />

      <section className="card space-y-5" aria-labelledby="search-prefs">
        <div>
          <h2 id="search-prefs" className="flex items-center gap-2 text-xl font-bold">
            <Search size={20} aria-hidden /> Search preferences
          </h2>
          <p className="text-sm text-ink-soft">What Jobim scans for every morning and how your jobs are sorted.</p>
        </div>
        <PreferencesForm profile={profile} />
      </section>

      <section className="card space-y-5" aria-labelledby="account-settings">
        <h2 id="account-settings" className="flex items-center gap-2 text-xl font-bold">
          <KeyRound size={20} aria-hidden /> Account settings
        </h2>
        <div>
          <p className="label">Email</p>
          <p className="text-ink-soft">{user?.email}</p>
        </div>
        <ChangePassword />
        <div className="border-t border-line pt-5">
          <form action="/auth/signout" method="post">
            <SubmitButton className="btn-quiet" pendingText="Logging out…">
              <LogOut size={16} aria-hidden /> Log out
            </SubmitButton>
          </form>
        </div>
      </section>

      <section className="flex gap-3 text-sm text-ink-soft">
        <ShieldCheck size={20} className="shrink-0 text-ink" aria-hidden />
        <div className="space-y-1">
        <p>Your resume, facts and applications are private to your account.</p>
        <p>To delete your account and all its data, contact the site owner. A self-serve option is coming.</p>
        </div>
      </section>
    </div>
  );
}
