import assert from "node:assert/strict";
import { beforeEach, test, vi } from "vitest";
import { NextResponse } from "next/server";

/**
 * usejunction.dev/releases/download/v<version>/<asset> sends the download on
 * to GitHub Releases and counts binaries by day and place. The count must never
 * slow or break an install, and it never stores the IP.
 */

const mocks = vi.hoisted(() => ({
  upsert: vi.fn(),
  enforceRateLimit: vi.fn(),
  logServerError: vi.fn(),
  deferred: [] as Array<() => unknown>,
}));

vi.mock("@usejunction/db", () => ({ prisma: { releaseDownloadDaily: { upsert: mocks.upsert } } }));
vi.mock("@/lib/security/rate-limit", () => ({ enforceRateLimit: mocks.enforceRateLimit }));
vi.mock("@/lib/errors/public", () => ({ logServerError: mocks.logServerError }));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => {
    mocks.deferred.push(task);
  },
}));

import { assetPlatform, downloadPlace, downloadSource, recordReleaseDownload, resolveReleaseDownload, totalDownloadsBy } from "@/lib/release-downloads";
import { GET, HEAD } from "../app/releases/download/[tag]/[asset]/route";

beforeEach(() => {
  mocks.deferred.length = 0;
  mocks.upsert.mockResolvedValue({});
  mocks.enforceRateLimit.mockResolvedValue(true);
});

const params = (tag: string, asset: string) => ({ params: Promise.resolve({ tag, asset }) });

function request(headers: Record<string, string> = {}) {
  return new Request("https://usejunction.dev/releases/download/v0.5.3/usejunction-linux-amd64", { headers });
}

async function runDeferred() {
  for (const task of mocks.deferred.splice(0)) await task();
}

test("only release files are served, and only at a release version", () => {
  assert.deepEqual(resolveReleaseDownload("v0.5.3", "usejunction-darwin-arm64"), {
    version: "0.5.3",
    asset: "usejunction-darwin-arm64",
    githubUrl: "https://github.com/use-junction/usejunction/releases/download/agent-v0.5.3/usejunction-darwin-arm64",
    counted: true,
  });
  assert.equal(resolveReleaseDownload("v0.5.3", "usejunction-darwin-arm64.app.zip")?.counted, true);
  assert.equal(resolveReleaseDownload("v1.0.0-beta.1", "usejunction-windows-amd64.exe")?.version, "1.0.0-beta.1");
  // Checksums and manifest are served but are not installs.
  assert.equal(resolveReleaseDownload("v0.5.3", "checksums.txt")?.counted, false);
  assert.equal(resolveReleaseDownload("v0.5.3", "manifest.json")?.counted, false);

  for (const [tag, asset] of [
    ["0.5.3", "usejunction-linux-amd64"],
    ["v0.5", "usejunction-linux-amd64"],
    ["v01.5.3", "usejunction-linux-amd64"],
    ["v0.5.3", "install.sh"],
    ["v0.5.3", "..%2F..%2Fevil"],
    ["v0.5.3/../../x", "usejunction-linux-amd64"],
  ]) {
    assert.equal(resolveReleaseDownload(tag, asset), null, `${tag} ${asset}`);
  }
});

test("the installer is told apart by its User-Agent", () => {
  assert.equal(downloadSource("usejunction-npm/0.5.3"), "npm");
  assert.equal(downloadSource("curl/8.7.1"), "install.sh");
  assert.equal(downloadSource("Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.22621.4391"), "install.ps1");
  assert.equal(downloadSource("Homebrew/4.4.0 (Macintosh; arm64 Mac OS X 15.1) curl/8.7.1"), "homebrew");
  assert.equal(downloadSource("Mozilla/5.0 (Macintosh)"), "other");
  assert.equal(downloadSource(null), "other");
});

test("the place comes from Vercel's geo headers, decoded, and is unknown without them", () => {
  const headers = new Headers({
    "x-vercel-ip-country": "br",
    "x-vercel-ip-country-region": "SP",
    "x-vercel-ip-city": "S%C3%A3o%20Paulo",
  });
  assert.deepEqual(downloadPlace(headers), { country: "BR", region: "SP", city: "São Paulo" });
  assert.deepEqual(downloadPlace(new Headers()), { country: "unknown", region: "unknown", city: "unknown" });
  assert.equal(downloadPlace(new Headers({ "x-vercel-ip-city": "%E0%A4%A" })).city, "%E0%A4%A");
});

test("a binary download redirects to GitHub at once and is counted afterwards by day, source and place", async () => {
  const req = request({
    "user-agent": "usejunction-npm/0.5.3",
    "x-vercel-ip-country": "LK",
    "x-vercel-ip-country-region": "11",
    "x-vercel-ip-city": "Colombo",
    "x-forwarded-for": "203.0.113.9",
  });
  const response = await GET(req, params("v0.5.3", "usejunction-linux-amd64"));

  assert.equal(response.status, 302);
  assert.equal(
    response.headers.get("location"),
    "https://github.com/use-junction/usejunction/releases/download/agent-v0.5.3/usejunction-linux-amd64",
  );
  assert.equal(response.headers.get("cache-control"), "no-store");
  // Nothing is written before the response goes out.
  assert.equal(mocks.upsert.mock.calls.length, 0);

  await runDeferred();
  assert.equal(mocks.upsert.mock.calls.length, 1);
  const call = mocks.upsert.mock.calls[0][0];
  const key = {
    day: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate())),
    version: "0.5.3",
    asset: "usejunction-linux-amd64",
    source: "npm",
    country: "LK",
    region: "11",
    city: "Colombo",
  };
  assert.deepEqual(call.where, { day_version_asset_source_country_region_city: key });
  assert.deepEqual(call.create, { ...key, count: 1 });
  assert.deepEqual(call.update, { count: { increment: 1 } });
  assert.doesNotMatch(JSON.stringify(call), /203\.0\.113\.9/, "the IP is never stored");
});

test("checksums, HEAD requests and unknown files are not counted", async () => {
  const checksums = await GET(request(), params("v0.5.3", "checksums.txt"));
  assert.equal(checksums.status, 302);
  const head = await HEAD(request(), params("v0.5.3", "usejunction-linux-amd64"));
  assert.equal(head.status, 302);
  const unknown = await GET(request(), params("v0.5.3", "something-else"));
  assert.equal(unknown.status, 404);
  assert.equal(unknown.headers.get("location"), null);

  await runDeferred();
  assert.equal(mocks.upsert.mock.calls.length, 0);
});

test("over the per-IP cap the download still works but is not counted", async () => {
  mocks.enforceRateLimit.mockResolvedValue(NextResponse.json({ error: "too many requests" }, { status: 429 }));
  const response = await GET(request(), params("v0.5.3", "usejunction-linux-amd64"));
  assert.equal(response.status, 302);
  await runDeferred();
  assert.equal(mocks.upsert.mock.calls.length, 0);
});

test("a database error is logged and never reaches the download", async () => {
  mocks.upsert.mockRejectedValue(new Error("db down"));
  const download = resolveReleaseDownload("v0.5.3", "usejunction-linux-amd64")!;
  await assert.doesNotReject(recordReleaseDownload(request(), download));
  assert.equal(mocks.logServerError.mock.calls[0][0], "release-download");
});

test("the report adds downloads up by country, largest first, and names platforms plainly", () => {
  const row = { day: new Date("2026-12-01"), version: "0.5.3", asset: "usejunction-linux-amd64", source: "npm", region: "x", city: "x" };
  const rows = [
    { ...row, country: "US", count: 2 },
    { ...row, country: "LK", count: 3 },
    { ...row, country: "US", count: 2 },
    { ...row, country: "DE", count: 1 },
  ];
  assert.deepEqual(totalDownloadsBy(rows, (r) => r.country), [
    { label: "US", downloads: 4 },
    { label: "LK", downloads: 3 },
    { label: "DE", downloads: 1 },
  ]);
  assert.equal(assetPlatform("usejunction-darwin-arm64.app.zip"), "darwin-arm64");
  assert.equal(assetPlatform("usejunction-windows-amd64.exe"), "windows-amd64");
});
