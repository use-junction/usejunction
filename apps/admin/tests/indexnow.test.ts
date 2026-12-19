import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/indexnow/route";
import { indexNowUrls } from "@/lib/public/indexnow";
import { buildSitemapEntries } from "@/content/registry";

const KEY = "public-indexnow-key";
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv("INDEXNOW_KEY", KEY);
  vi.stubEnv("CRON_SECRET", "test-cron-secret");
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function post(query = "", auth?: string) {
  return POST(
    new NextRequest(`https://usejunction.dev/api/indexnow${query}`, {
      method: "POST",
      headers: auth ? { authorization: auth } : {},
    }),
  );
}

test("the public IndexNow key no longer triggers a submission", async () => {
  // The key is served at /indexnow-key.txt, so anyone has it.
  expect((await post(`?key=${KEY}`)).status).toBe(401);
  expect((await post("", `Bearer ${KEY}`)).status).toBe(401);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("CRON_SECRET with since submits only pages changed on or after that day", async () => {
  const res = await post("?since=2026-12-04", "Bearer test-cron-secret");
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body.urls).toContain("https://usejunction.dev/guides/see-team-ai-coding-usage");
  expect(body.urls.length).toBeLessThan(buildSitemapEntries().length);
  for (const url of body.urls) {
    const entry = buildSitemapEntries().find((item) => url.endsWith(item.path === "/" ? "usejunction.dev" : item.path));
    expect(String(entry?.lastModified).slice(0, 10) >= "2026-12-04", url).toBe(true);
  }
  const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
  expect(sent).toMatchObject({ host: "usejunction.dev", key: KEY, keyLocation: "https://usejunction.dev/indexnow-key.txt" });
  expect(sent.urlList).toEqual(body.urls);
});

test("without since every sitemap page is submitted; a future since submits nothing", async () => {
  expect(indexNowUrls()).toHaveLength(buildSitemapEntries().length);
  const res = await post("?since=2999-01-01", "Bearer test-cron-secret");
  expect(await res.json()).toMatchObject({ submitted: 0, ok: true, urls: [] });
  expect(fetchMock).not.toHaveBeenCalled();
});

test("a malformed since is rejected", async () => {
  expect((await post("?since=yesterday", "Bearer test-cron-secret")).status).toBe(400);
});
