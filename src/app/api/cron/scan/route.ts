import { NextResponse, type NextRequest } from "next/server";
import { allTargetRoles, appOrigin, startScan } from "@/lib/jobs/scan";

// Daily scan, triggered by Vercel Cron (see vercel.json). Vercel sends the CRON_SECRET as a bearer token.
export async function GET(request: NextRequest) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const roles = await allTargetRoles();
  const result = await startScan(roles, appOrigin(request.nextUrl.origin));
  return NextResponse.json({ roles, ...result });
}
