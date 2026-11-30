import { after, NextResponse } from "next/server";
import { recordReleaseDownload, resolveReleaseDownload } from "@/lib/release-downloads";

// Sends a release download on to GitHub and counts it by place afterwards, so
// the count never slows or breaks an install. See lib/release-downloads.ts.
export async function GET(req: Request, { params }: { params: Promise<{ tag: string; asset: string }> }) {
  const { tag, asset } = await params;
  const download = resolveReleaseDownload(tag, asset);
  if (!download) return NextResponse.json({ error: "not found" }, { status: 404 });

  if (download.counted) after(() => recordReleaseDownload(req, download));

  return NextResponse.redirect(download.githubUrl, {
    status: 302,
    headers: { "cache-control": "no-store" },
  });
}

export async function HEAD(_req: Request, context: { params: Promise<{ tag: string; asset: string }> }) {
  // A HEAD request (curl -I, link checkers) is answered but not counted.
  const { tag, asset } = await context.params;
  const download = resolveReleaseDownload(tag, asset);
  if (!download) return new NextResponse(null, { status: 404 });
  return NextResponse.redirect(download.githubUrl, { status: 302, headers: { "cache-control": "no-store" } });
}
