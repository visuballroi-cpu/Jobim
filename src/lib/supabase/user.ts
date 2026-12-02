import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The signed-in user from the session JWT, verified locally (no network round trip).
 * Row Level Security still enforces access on every query.
 */
export async function currentUser(supabase: SupabaseClient): Promise<{ id: string; email: string } | null> {
  const { data } = await supabase.auth.getClaims();
  const c = data?.claims;
  return c?.sub ? { id: c.sub, email: (c.email as string | undefined) ?? "" } : null;
}
