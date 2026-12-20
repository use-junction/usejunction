import { expect, test } from "vitest";
import { BLOG_POSTS } from "@/content/blog";
import { ALL_CONTENT_PAGES, buildSitemapEntries } from "@/content/registry";
import { findResource, resourceCategoryCounts, resourceItems, resourceParams } from "@/content/resource-items";
import { RESOURCE_CATEGORIES, RESOURCE_ENTRIES, resourcePath, resourceRedirects } from "@/content/resources";
import { buildBlogPostJsonLd } from "@/lib/public/json-ld";
import { blogPostMetadata } from "@/lib/public/seo-metadata";
import { FOOTER_COLUMNS, navLinks } from "@/lib/public/config";
import { isPublicPath } from "@/auth.config";

const resources = BLOG_POSTS;

// These are the URLs search engines indexed. Listing a post on /resources must never change them.
const LIVE_URLS = {
  "check-claude-team-usage": "/blog/check-claude-team-usage",
  "claude-for-startups-team-seats": "/blog/claude-for-startups-team-seats",
  "codexbar-for-teams": "/blog/codexbar-for-teams",
  "codeburn-alternative-for-teams": "/blog/codeburn-alternative-for-teams",
  "see-my-teams-ai-spend": "/blog/see-my-teams-ai-spend",
  "ai-coding-observability-vs-jellyfish-dx-linearb": "/blog/ai-coding-observability-vs-jellyfish-dx-linearb",
  "what-is-ai-coding-observability": "/blog/what-is-ai-coding-observability",
  "claude-premium-vs-standard-seat": "/guides/claude-premium-vs-standard-seat",
  "change-claude-team-seat": "/blog/change-claude-team-seat",
  "claude-for-startups-seat-setup": "/blog/claude-for-startups-seat-setup",
  "claude-team-usage-limits": "/guides/claude-team-usage-limits",
  "claude-enterprise-analytics-api": "/guides/claude-enterprise-analytics-api",
  "see-plan-usage-and-waste": "/guides/see-plan-usage-and-waste",
  "see-team-ai-coding-usage": "/guides/see-team-ai-coding-usage",
  "personal-vs-company-api-keys": "/guides/personal-vs-company-api-keys",
  "open-source-wakatime-alternative-for-ai-coding": "/guides/open-source-wakatime-alternative-for-ai-coding",
  "claude-usage-tracker": "/guides/claude-usage-tracker",
  "claude-usage-credits": "/guides/claude-usage-credits",
  "when-does-claude-usage-reset": "/guides/when-does-claude-usage-reset",
  "claude-code-cost-usage-team": "/guides/claude-code-cost-usage-team",
  "check-codex-usage-limits": "/guides/check-codex-usage-limits",
  "grok-build-usage-limits": "/guides/grok-build-usage-limits",
  "copilot-ai-credits": "/guides/copilot-ai-credits",
  "what-is-tokenmaxxing": "/blog/what-is-tokenmaxxing",
  "grok-build-vs-claude-code-vs-codex-pricing": "/blog/grok-build-vs-claude-code-vs-codex-pricing",
  "codexbar-for-windows": "/blog/codexbar-for-windows",
  "litellm-alternative-claude-code-spend": "/blog/litellm-alternative-claude-code-spend",
};

test("every post keeps the URL it was published and indexed at", () => {
  expect(Object.fromEntries(resources.map((item) => [item.slug, item.path]))).toEqual(LIVE_URLS);
  for (const item of resources) expect(item.path, item.slug).toBe(resourcePath(item.slug));
  // No category entry is left pointing at a page that no longer exists.
  expect(RESOURCE_ENTRIES.map((entry) => entry.slug).sort()).toEqual(resources.map((item) => item.slug).sort());
});

test("each category has something in it, and the counts add up to every resource", () => {
  const counts = resourceCategoryCounts();
  for (const { category, count } of counts) expect(count, category.slug).toBeGreaterThan(0);
  expect(counts.reduce((sum, { count }) => sum + count, 0)).toBe(resourceItems().length);
  expect(resourceItems("claude").every((item) => item.category.slug === "claude")).toBe(true);
});

test("only the old index pages redirect; no post URL is redirected", () => {
  const redirects = resourceRedirects();
  const bySource = new Map(redirects.map((redirect) => [redirect.source, redirect.destination]));
  expect(bySource.get("/blog")).toBe("/resources");
  expect(bySource.get("/guides")).toBe("/resources");
  expect(bySource.get("/blog/rss.xml")).toBe("/resources/rss.xml");
  for (const item of resources) expect(bySource.has(item.path), item.path).toBe(false);
  expect(bySource.get("/blog/visibility-before-control")).toBe("/blog/what-is-ai-coding-observability");
  expect(bySource.get("/blog/stop-wasting-ai-coding-seats")).toBe("/guides/see-plan-usage-and-waste");
  for (const redirect of redirects) {
    expect(redirect.permanent).toBe(true);
    expect(bySource.has(redirect.destination), `${redirect.source} → ${redirect.destination} chains`).toBe(false);
  }
});

test("resources are public, so signed-out readers aren't sent to the login page", () => {
  for (const path of ["/resources", "/resources/claude", "/resources/rss.xml", ...resources.map((item) => item.path)]) {
    expect(isPublicPath(path), path).toBe(true);
  }
  // Post images are still served from /blog/<slug>/.
  expect(isPublicPath("/blog/check-claude-team-usage/menu-analytics.webp")).toBe(true);
});

test("a post only opens at its own URL", () => {
  expect(findResource("blog", "check-claude-team-usage")?.slug).toBe("check-claude-team-usage");
  expect(findResource("guides", "see-plan-usage-and-waste")?.slug).toBe("see-plan-usage-and-waste");
  expect(findResource("guides", "check-claude-team-usage")).toBeUndefined();
  expect(findResource("blog", "nope")).toBeUndefined();
  expect([...resourceParams("blog"), ...resourceParams("guides")]).toHaveLength(resources.length);
});

test("pages link to posts at their live URLs, never at a /resources/<category>/<slug> address", () => {
  const pages = JSON.stringify([...BLOG_POSTS, ...ALL_CONTENT_PAGES]);
  expect(pages).not.toMatch(/\/resources\/(claude|usage|spend|observability)\/[a-z0-9-]+/);
  expect(pages).not.toMatch(/"\/(blog|guides)"/);
  expect(navLinks).toContainEqual({ href: "/resources", label: "Resources" });
  expect(FOOTER_COLUMNS.product).toContainEqual({ label: "Resources", href: "/resources" });
});

test("a post's structured data names its category and sits under Resources", () => {
  const post = BLOG_POSTS.find((item) => item.slug === "check-claude-team-usage")!;
  const graph = buildBlogPostJsonLd(post);
  const article = graph.find((node) => node["@type"] === "BlogPosting");
  const crumbs = graph.find((node) => node["@type"] === "BreadcrumbList")?.itemListElement as { name: string; item: string }[];
  expect(article?.articleSection).toBe("Claude");
  expect(crumbs.map((crumb) => crumb.name)).toEqual(["Home", "Resources", "Claude", post.title]);
  expect(crumbs[2]?.item).toMatch(/\/resources\/claude$/);
  expect(RESOURCE_CATEGORIES.map((category) => category.slug)).toEqual(["claude", "usage", "spend", "observability"]);
});

test("a post's search title is the <title> as written; the pages that already rank keep theirs", () => {
  const titles = BLOG_POSTS.flatMap((item) => (item.seoTitle ? [item.seoTitle] : []));
  expect(new Set(titles).size).toBe(titles.length);
  const bySlug = Object.fromEntries(BLOG_POSTS.map((item) => [item.slug, item]));

  // No "— UseJunction" suffix: it pushed every title past the ~60 characters Google shows.
  const startups = bySlug["claude-for-startups-team-seats"];
  expect(blogPostMetadata(startups).title).toEqual({ absolute: startups.seoTitle });
  // 237 impressions and no clicks in three months (Search Console, Sept–Nov 2026): the old title only spoke to people already in the program.
  expect(startups.seoTitle).toMatch(/^Claude for Startups:/);
  // Share cards and the page heading keep the full title.
  expect(blogPostMetadata(startups).openGraph?.title).toBe(startups.title);

  // The pages that already bring search clicks keep the <title> they rank with: the full title plus the site name.
  for (const slug of ["check-claude-team-usage", "claude-premium-vs-standard-seat", "claude-enterprise-analytics-api", "see-my-teams-ai-spend"]) {
    expect(blogPostMetadata(bySlug[slug]).title, slug).toBe(bySlug[slug].title);
  }
});

test("the sitemap lists each post's screenshots, so image search can find them", () => {
  const entries = new Map(buildSitemapEntries().map((entry) => [entry.path, entry]));
  for (const post of BLOG_POSTS) expect(entries.get(post.path)?.images?.length, post.slug).toBeGreaterThanOrEqual(1);
  expect(entries.get("/blog/check-claude-team-usage")?.images).toContain("/blog/check-claude-team-usage/menu-analytics.webp");
  expect(entries.get("/")?.images).toBeUndefined();
});

test("the Claude posts answer the searches that reach the site without a click", () => {
  const bySlug = Object.fromEntries(BLOG_POSTS.map((item) => [item.slug, item]));
  const headings = (slug: string) => bySlug[slug].blocks.flatMap((block) => (block.type === "heading" ? [block.text] : []));
  // "claude pooled usage", "can admins see my claude code prompts", "claude team premium seat price".
  expect(headings("claude-team-usage-limits")).toContain("Is Claude Team usage pooled?");
  expect(headings("check-claude-team-usage")).toContain("Can admins see my Claude Code prompts?");
  expect(headings("claude-premium-vs-standard-seat")).toContain("How much does a Claude Premium seat cost?");
  expect(JSON.stringify(bySlug["claude-premium-vs-standard-seat"].blocks)).toContain("$125");
});

test("the usage guides target the biggest searches the product answers, and the ranking Claude post links to them", () => {
  // Google Trends, Dec 2026 (reports/search-demand-google-trends-2026-12-11.md): "claude usage" is about 100k–150k
  // searches a month, "codex usage" 55k–85k, "usage credits" 30k–45k. Each guide carries its search phrase in its title.
  const bySlug = Object.fromEntries(BLOG_POSTS.map((item) => [item.slug, item]));
  const guides = {
    "claude-usage-tracker": [/^Claude Usage Tracker/, "claude usage tracker"],
    "claude-usage-credits": [/^Claude Usage Credits/, "claude usage credits"],
    "when-does-claude-usage-reset": [/^When Does Claude Usage Reset\?/, "when does claude usage reset"],
    "claude-code-cost-usage-team": [/^Claude Code Cost and Usage/, "claude code cost"],
    "check-codex-usage-limits": [/Codex Usage, Limits/, "check codex usage"],
  } as const;
  const sitemap = new Map(buildSitemapEntries().map((entry) => [entry.path, entry]));
  for (const [slug, [title, keyword]] of Object.entries(guides)) {
    const post = bySlug[slug];
    expect(post, slug).toBeDefined();
    expect(post.seoTitle, slug).toMatch(title);
    expect(post.seoTitle!.length, slug).toBeLessThanOrEqual(60);
    expect(post.primaryKeyword, slug).toBe(keyword);
    expect(sitemap.has(post.path), slug).toBe(true);
  }
  // The admin post ranks for "check claude team usage"; readers who aren't admins go on to the personal guides.
  const related = bySlug["check-claude-team-usage"].relatedPaths;
  for (const path of ["/guides/claude-usage-tracker", "/guides/claude-usage-credits"]) expect(related).toContain(path);
  expect(bySlug["claude-team-usage-limits"].relatedPaths).toContain("/guides/when-does-claude-usage-reset");
  expect(bySlug["codexbar-for-teams"].relatedPaths).toContain("/guides/check-codex-usage-limits");
});

// Searches sized in reports/blog-opportunities-competitor-search-2026-12-19.md. Each post has to say the words people type
// in its search title, its heading and its address, or it can't rank for them.
test.each([
  ["grok-build-usage-limits", "grok build usage", /Grok Build Usage/],
  ["copilot-ai-credits", "copilot ai credits", /Copilot AI Credits/],
  ["what-is-tokenmaxxing", "tokenmaxxing", /What Is Tokenmaxxing\?/],
  ["grok-build-vs-claude-code-vs-codex-pricing", "grok build vs claude code", /Grok Build vs Claude Code vs Codex/],
  ["codexbar-for-windows", "codexbar windows", /CodexBar for Windows/],
  ["litellm-alternative-claude-code-spend", "litellm alternative", /LiteLLM Alternative/],
] as const)("%s carries its search phrase and is in the sitemap", (slug, keyword, phrase) => {
  const post = BLOG_POSTS.find((item) => item.slug === slug)!;
  expect(post.primaryKeyword).toBe(keyword);
  expect(post.seoTitle).toMatch(phrase);
  expect(post.title).toMatch(phrase);
  for (const word of keyword.split(" ").filter((part) => part !== "vs")) expect(post.path, word).toContain(word);
  expect(buildSitemapEntries().some((entry) => entry.path === post.path)).toBe(true);
});

test("the Grok Build posts say it used to be Cursor, and the Copilot post gives the credit price", () => {
  const bySlug = Object.fromEntries(BLOG_POSTS.map((item) => [item.slug, item]));
  for (const slug of ["grok-build-usage-limits", "grok-build-vs-claude-code-vs-codex-pricing"]) {
    expect(bySlug[slug].faq!.map((item) => item.question), slug).toContain("Is Grok Build the same as Cursor?");
  }
  expect(bySlug["copilot-ai-credits"].answer).toContain("$0.01");
  expect(JSON.stringify(bySlug["copilot-ai-credits"].blocks)).toContain("1,900");
});
