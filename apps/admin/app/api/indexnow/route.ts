import { NextRequest, NextResponse } from "next/server";
import { getIndexNowKey, indexNowUrls, submitUrls } from "@/lib/public/indexnow";

/**
 * Tell IndexNow which public pages changed. Called by .github/workflows/indexnow.yml after
 * each production deploy with ?since=<previous deploy day>; without `since` it submits every page.
 *
 * Guarded by CRON_SECRET, not the IndexNow key: that key is public at /indexnow-key.txt by design.
 */
function authorize(request: NextRequest): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret || "development-cron"}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}

export async function POST(request: NextRequest) {
  const denied = authorize(request);
  if (denied) return denied;

  if (!getIndexNowKey()) {
    return NextResponse.json({ error: "IndexNow is not configured." }, { status: 503 });
  }

  const since = request.nextUrl.searchParams.get("since") ?? undefined;
  if (since !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(since)) {
    return NextResponse.json({ error: "since must be YYYY-MM-DD" }, { status: 400 });
  }

  const urls = indexNowUrls(since);
  const result = await submitUrls(urls);
  return NextResponse.json({ ...result, since: since ?? null, urls }, { status: result.ok ? 200 : 502 });
}
