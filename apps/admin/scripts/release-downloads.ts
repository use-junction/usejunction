// Prints where release binaries were downloaded from, counted by
// usejunction.dev/releases/download (npx usejunction and the install scripts).
//
//   pnpm --filter @usejunction/admin downloads:report             # last 30 days
//   pnpm --filter @usejunction/admin downloads:report --days 7
//
// Reads DATABASE_URL from the environment, else apps/admin/.env (the package
// script loads it with dotenv, which never overrides a value already set). Point
// it at production with DATABASE_URL=<prod url> to see real downloads.
import { prisma } from "@usejunction/db";
import { assetPlatform, totalDownloadsBy, type DownloadRow, type DownloadTotal } from "@/lib/release-downloads";

function days(): number {
  const at = process.argv.indexOf("--days");
  const value = at >= 0 ? Number(process.argv[at + 1]) : 30;
  if (!Number.isInteger(value) || value < 1) throw new Error("--days takes a whole number of days, like --days 7");
  return value;
}

function table(title: string, totals: DownloadTotal[], limit = 15) {
  const all = totals.reduce((sum, row) => sum + row.downloads, 0);
  const shown = totals.slice(0, limit);
  const width = Math.max(title.length, ...shown.map((row) => row.label.length));
  console.log(`\n${title.padEnd(width)}  Downloads  Share`);
  console.log(`${"-".repeat(width)}  ---------  -----`);
  for (const row of shown) {
    const share = all ? `${Math.round((row.downloads / all) * 100)}%` : "-";
    console.log(`${row.label.padEnd(width)}  ${String(row.downloads).padStart(9)}  ${share.padStart(5)}`);
  }
  if (totals.length > limit) console.log(`… and ${totals.length - limit} more`);
}

async function main() {
  const window = days();
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (window - 1));

  const rows: DownloadRow[] = await prisma.releaseDownloadDaily.findMany({
    where: { day: { gte: since } },
    select: { day: true, version: true, asset: true, source: true, country: true, region: true, city: true, count: true },
  });
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  console.log(`Release downloads through usejunction.dev, last ${window} days (since ${since.toISOString().slice(0, 10)}): ${total}`);
  if (total === 0) return;

  table("Country", totalDownloadsBy(rows, (row) => row.country));
  table("City", totalDownloadsBy(rows, (row) => `${row.city}, ${row.country}`));
  table("Platform", totalDownloadsBy(rows, (row) => assetPlatform(row.asset)));
  table("Installed with", totalDownloadsBy(rows, (row) => row.source));
  table("Version", totalDownloadsBy(rows, (row) => row.version));
  table("Day", totalDownloadsBy(rows, (row) => row.day.toISOString().slice(0, 10)).sort((a, b) => b.label.localeCompare(a.label)), 31);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
