import { prisma } from "@usejunction/db";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { logServerError } from "@/lib/errors/public";

/**
 * usejunction.dev/releases/download/v<version>/<asset> sends every request on
 * to the same file on GitHub Releases, and counts binary downloads per day and
 * place. `npx usejunction` and the install scripts download through it.
 *
 * Only the place Vercel derives from the request is kept (country, region,
 * city). The IP is used for nothing but the per-IP cap on counting, and is not
 * stored with the count.
 */

export const GITHUB_RELEASES = "https://github.com/use-junction/usejunction/releases/download";

const BINARIES = [
  "usejunction-darwin-arm64",
  "usejunction-darwin-amd64",
  "usejunction-linux-arm64",
  "usejunction-linux-amd64",
  "usejunction-windows-amd64.exe",
  "usejunction-windows-arm64.exe",
  "usejunction-darwin-arm64.app.zip",
  "usejunction-darwin-amd64.app.zip",
] as const;
const COUNTED = new Set<string>(BINARIES);
const SERVED = new Set<string>([...BINARIES, "checksums.txt", "manifest.json"]);

const TAG = /^v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?)$/;

// More downloads than this from one IP in a day still work, but are not counted.
const COUNT_LIMIT_PER_IP_PER_DAY = 30;

export type ReleaseDownload = { version: string; asset: string; githubUrl: string; counted: boolean };

/** The GitHub file for `/releases/download/<tag>/<asset>`, or null for anything we do not serve. */
export function resolveReleaseDownload(tag: string, asset: string): ReleaseDownload | null {
  const version = TAG.exec(tag)?.[1];
  if (!version || !SERVED.has(asset)) return null;
  return {
    version,
    asset,
    githubUrl: `${GITHUB_RELEASES}/agent-v${version}/${asset}`,
    counted: COUNTED.has(asset),
  };
}

export type DownloadSource = "npm" | "install.sh" | "install.ps1" | "homebrew" | "other";

/** Which installer made the request, from its User-Agent. */
export function downloadSource(userAgent: string | null): DownloadSource {
  const ua = userAgent ?? "";
  if (/^usejunction-npm\//i.test(ua)) return "npm";
  if (/^curl\//i.test(ua)) return "install.sh";
  if (/PowerShell/i.test(ua)) return "install.ps1";
  if (/Homebrew/i.test(ua)) return "homebrew";
  return "other";
}

function geoHeader(headers: Headers, name: string): string {
  const raw = headers.get(name)?.trim();
  if (!raw) return "unknown";
  let value = raw;
  try {
    // Vercel URL-encodes the city (São Paulo arrives as S%C3%A3o%20Paulo).
    value = decodeURIComponent(raw);
  } catch {
    /* keep it as sent */
  }
  return value.slice(0, 80) || "unknown";
}

export type DownloadPlace = { country: string; region: string; city: string };

export function downloadPlace(headers: Headers): DownloadPlace {
  return {
    country: headers.get("x-vercel-ip-country")?.trim() ? geoHeader(headers, "x-vercel-ip-country").toUpperCase() : "unknown",
    region: geoHeader(headers, "x-vercel-ip-country-region"),
    city: geoHeader(headers, "x-vercel-ip-city"),
  };
}

function utcDay(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** Adds one to today's count for this file and place. Never throws. */
export async function recordReleaseDownload(req: Request, download: ReleaseDownload, now = new Date()): Promise<void> {
  if (!download.counted) return;
  try {
    const allowed = await enforceRateLimit(req, {
      key: "release-download",
      limit: COUNT_LIMIT_PER_IP_PER_DAY,
      windowSeconds: 24 * 60 * 60,
    });
    if (allowed !== true) return;

    const key = {
      day: utcDay(now),
      version: download.version,
      asset: download.asset,
      source: downloadSource(req.headers.get("user-agent")),
      ...downloadPlace(req.headers),
    };
    await prisma.releaseDownloadDaily.upsert({
      where: { day_version_asset_source_country_region_city: key },
      update: { count: { increment: 1 } },
      create: { ...key, count: 1 },
    });
  } catch (error) {
    logServerError("release-download", error, { version: download.version, asset: download.asset });
  }
}

export type DownloadRow = DownloadPlace & { day: Date; version: string; asset: string; source: string; count: number };
export type DownloadTotal = { label: string; downloads: number };

/** Totals by one dimension, largest first (ties by label), for the downloads report. */
export function totalDownloadsBy(rows: DownloadRow[], label: (row: DownloadRow) => string): DownloadTotal[] {
  const totals = new Map<string, number>();
  for (const row of rows) totals.set(label(row), (totals.get(label(row)) ?? 0) + row.count);
  return [...totals]
    .map(([name, downloads]) => ({ label: name, downloads }))
    .sort((a, b) => b.downloads - a.downloads || a.label.localeCompare(b.label));
}

/** The platform a release file is for: usejunction-darwin-arm64.app.zip -> darwin-arm64. */
export function assetPlatform(asset: string): string {
  return asset.replace(/^usejunction-/, "").replace(/(\.app\.zip|\.exe)$/, "");
}
