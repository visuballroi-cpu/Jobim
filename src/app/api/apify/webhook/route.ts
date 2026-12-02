import { NextResponse, type NextRequest } from "next/server";
import { importRun, webhookSecret } from "@/lib/jobs/scan";

export const maxDuration = 60;

// Apify calls this when a scraper run finishes. The shared secret in the URL proves it's our run.
export async function POST(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get("secret");
  const source = request.nextUrl.searchParams.get("source") ?? "";
  if (!secret || secret !== webhookSecret()) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const payload = await request.json().catch(() => null);
  const run = payload?.resource;
  if (!run?.id || !run?.defaultDatasetId) return NextResponse.json({ error: "bad payload" }, { status: 400 });

  try {
    const result = await importRun(source, run.id, run.defaultDatasetId, payload.eventType === "ACTOR.RUN.SUCCEEDED");
    console.info(`[import] ${source} ${payload.eventType}: ${JSON.stringify(result)}`);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    console.error(`[import] ${source} failed: ${(e as Error).message}`);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
