import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listResumes, pickId } from "@/lib/resume/store";
import { SubmitButton } from "@/components/submit-button";
import { createResume } from "../manage-actions";
import { RoleList } from "../resume-switcher";

// Per-user page: always rendered on request.
export const instant = false;

export default async function NewResumePage({ searchParams }: PageProps<"/resume/new">) {
  const from = pickId((await searchParams).from);
  const supabase = await createClient();
  const [all, { data: profile }] = await Promise.all([listResumes(supabase), supabase.from("profiles").select("target_roles").maybeSingle()]);
  const roles: string[] = profile?.target_roles ?? [];
  const defaultFrom = (from && all.some((r) => r.id === from) && from) || all[0]?.id || "blank";

  return (
    <div className="max-w-xl card space-y-5">
      <Link href={from ? `/resume?id=${from}` : "/resume"} className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
        Back to My resume
      </Link>
      <div>
        <h1 className="text-2xl font-bold">New resume</h1>
        <p className="mt-1 text-ink-soft">
          Make a version for a specific kind of role. Start from a copy of one you have, then edit it and get a review aimed at that role.
        </p>
      </div>
      <form action={createResume} className="space-y-4">
        <div>
          <label className="label" htmlFor="new-name">
            Name
          </label>
          <input id="new-name" name="name" required maxLength={80} autoFocus className="input" placeholder="e.g. QA lead version" />
        </div>
        <div>
          <label className="label" htmlFor="new-role">
            Role it&apos;s aimed at <span className="font-normal text-ink-soft">(optional)</span>
          </label>
          <input id="new-role" name="targetRole" maxLength={120} list="role-list-new" className="input" placeholder="e.g. Customer Success Manager" />
          <RoleList id="role-list-new" roles={roles} />
        </div>
        <div>
          <label className="label" htmlFor="new-from">
            Start from
          </label>
          <select id="new-from" name="from" defaultValue={defaultFrom} className="input">
            {all.map((r) => (
              <option key={r.id} value={r.id}>
                A copy of {r.name}
              </option>
            ))}
            <option value="blank">A blank resume</option>
          </select>
        </div>
        <SubmitButton className="btn w-full" pendingText="Creating…">
          Create resume
        </SubmitButton>
      </form>
    </div>
  );
}
