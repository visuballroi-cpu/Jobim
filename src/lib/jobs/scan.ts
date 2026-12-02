import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { SOURCES, sourceById } from "./sources";
import type { JobRow } from "./normalize";

const APIFY = "https://api.apify.com/v2";

function token() {
  const t = process.env.APIFY_TOKEN;
  if (!t) throw new Error("APIFY_TOKEN is not set in Vercel");
  return t;
}

export function webhookSecret() {
  const s = process.env.APIFY_WEBHOOK_SECRET;
  if (!s) throw new Error("APIFY_WEBHOOK_SECRET is not set in Vercel");
  return s;
}

/** Public base URL of the app (Apify must reach the webhook). */
export function appOrigin(fallback?: string) {
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return prod ? `https://${prod}` : (fallback ?? "http://localhost:3000");
}

/** Every target role across all users — jobs are shared, so each role is searched once. */
export async function allTargetRoles(): Promise<string[]> {
  const db = createAdminClient();
  const { data } = await db.from("profiles").select("target_roles");
  const roles = new Set<string>();
  for (const p of data ?? []) for (const r of p.target_roles ?? []) if (r.trim()) roles.add(r.trim());
  return [...roles].slice(0, 8); // cost guard
}

/**
 * Starts one Apify run per source. Runs finish asynchronously; Apify calls our webhook
 * on success, which imports the results (see importRun).
 */
export async function startScan(queries: string[], origin: string) {
  if (!queries.length) return { started: 0, reason: "No target roles yet — add them on your profile." };
  const db = createAdminClient();
  const results: { source: string; ok: boolean; error?: string }[] = [];

  for (const source of SOURCES) {
    const hook = [
      {
        eventTypes: ["ACTOR.RUN.SUCCEEDED", "ACTOR.RUN.FAILED", "ACTOR.RUN.TIMED_OUT"],
        requestUrl: `${origin}/api/apify/webhook?source=${source.id}&secret=${encodeURIComponent(webhookSecret())}`,
      },
    ];
    const url = `${APIFY}/acts/${source.actor}/runs?token=${token()}&webhooks=${Buffer.from(JSON.stringify(hook)).toString("base64")}`;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(source.input(queries)),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
      const { error: dbError } = await db.from("scan_runs").insert({ source: source.id, apify_run_id: body.data.id, queries });
      if (dbError) console.error(`[scan] couldn't record run for ${source.id}: ${dbError.message}`);
      results.push({ source: source.id, ok: true });
    } catch (e) {
      const error = (e as Error).message;
      await db.from("scan_runs").insert({ source: source.id, queries, status: "failed", error, finished_at: new Date().toISOString() });
      results.push({ source: source.id, ok: false, error });
    }
  }
  return { started: results.filter((r) => r.ok).length, results };
}

/** Called by the webhook: fetch the run's dataset, normalize, upsert into the shared jobs table. */
export async function importRun(sourceId: string, runId: string, datasetId: string, succeeded: boolean) {
  const db = createAdminClient();
  const source = sourceById(sourceId);
  if (!source) throw new Error(`Unknown source ${sourceId}`);

  if (!succeeded) {
    await db.from("scan_runs").update({ status: "failed", error: "Apify run failed or timed out", finished_at: new Date().toISOString() }).eq("apify_run_id", runId);
    return { saved: 0, items: 0 };
  }

  const res = await fetch(`${APIFY}/datasets/${datasetId}/items?clean=true&format=json&token=${token()}`);
  if (!res.ok) throw new Error(`Dataset fetch failed: HTTP ${res.status}`);
  const items = (await res.json()) as Record<string, unknown>[];

  const rows = items.map((it) => source.map(it)).filter((r): r is JobRow => !!r);
  console.info(`[import] ${sourceId}: ${items.length} items, ${rows.length} usable`);
  // De-duplicate within the batch on the conflict key.
  const unique = [...new Map(rows.map((r) => [`${r.source}:${r.external_id}`, r])).values()];

  let saved = 0;
  for (let i = 0; i < unique.length; i += 100) {
    const { error, count } = await db
      .from("jobs")
      .upsert(unique.slice(i, i + 100), { onConflict: "source,external_id", count: "exact" });
    if (error) throw new Error(error.message);
    saved += count ?? 0;
  }

  await db
    .from("scan_runs")
    .update({ status: "succeeded", items_found: items.length, jobs_saved: saved, finished_at: new Date().toISOString() })
    .eq("apify_run_id", runId);
  return { saved, items: items.length };
}
