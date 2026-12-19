import { buildSitemapEntries } from "@/content/registry";
import { absoluteUrl, getSiteUrl } from "@/lib/public/site-url";

export function getIndexNowKey(): string | null {
  const key = process.env.INDEXNOW_KEY?.trim();
  return key && key.length >= 8 ? key : null;
}

export function getKeyLocation(): string {
  return absoluteUrl("/indexnow-key.txt");
}

/**
 * Public URLs to tell IndexNow about. With `since` (YYYY-MM-DD), only pages whose
 * sitemap lastmod is on or after that day: IndexNow wants changed URLs, not the whole site.
 */
export function indexNowUrls(since?: string): string[] {
  return buildSitemapEntries()
    .filter((entry) => !since || (entry.lastModified !== undefined && String(entry.lastModified).slice(0, 10) >= since))
    .map((entry) => absoluteUrl(entry.path));
}

/**
 * Submit URLs to the IndexNow API (Bing, Yandex, Seznam, Naver; Bing feeds ChatGPT search and Copilot).
 * No-op unless INDEXNOW_KEY is set.
 */
export async function submitUrls(urlList: string[]): Promise<{ submitted: number; ok: boolean; status?: number }> {
  const key = getIndexNowKey();
  if (!key) return { submitted: 0, ok: false };
  if (urlList.length === 0) return { submitted: 0, ok: true };

  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(getSiteUrl()).host,
      key,
      keyLocation: getKeyLocation(),
      urlList,
    }),
  });

  return { submitted: urlList.length, ok: response.ok, status: response.status };
}
