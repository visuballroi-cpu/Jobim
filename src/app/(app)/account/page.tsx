import { createClient } from "@/lib/supabase/server";
import { ChangePassword } from "./change-password";
import { PreferencesForm } from "./preferences-form";

// Per-user page: always rendered on request.
export const instant = false;

export default async function AccountPage() {
  const supabase = await createClient();
  const [
    {
      data: { user },
    },
    { data: profile },
  ] = await Promise.all([supabase.auth.getUser(), supabase.from("profiles").select("*").maybeSingle()]);

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">My account</h1>

      <section className="card space-y-5" aria-labelledby="search-prefs">
        <div>
          <h2 id="search-prefs" className="text-xl font-bold">
            Search preferences
          </h2>
          <p className="text-sm text-ink-soft">What Jobim scans for every morning and how your jobs are sorted.</p>
        </div>
        <PreferencesForm profile={profile} />
      </section>

      <section className="card space-y-5" aria-labelledby="account-settings">
        <h2 id="account-settings" className="text-xl font-bold">
          Account settings
        </h2>
        <div>
          <p className="label">Email</p>
          <p className="text-ink-soft">{user?.email}</p>
        </div>
        <ChangePassword />
        <div className="border-t border-line pt-5">
          <form action="/auth/signout" method="post">
            <button className="btn-quiet">Log out</button>
          </form>
        </div>
      </section>

      <section className="space-y-1 text-sm text-ink-soft">
        <p>Your resume, facts and applications are private to your account.</p>
        <p>To delete your account and all its data, contact the site owner. A self-serve option is coming.</p>
      </section>
    </div>
  );
}
