import assert from "node:assert/strict";
import { test } from "vitest";
import { ALL_CONTENT_PAGES, AEO_CITE_PATHS, buildSitemapEntries, contentBreadcrumbs } from "../content/registry";
import { buildLlmsTxt } from "../lib/public/llms-txt";
import { buildHomeJsonLd } from "../lib/public/json-ld";
import { AEO_FACTS } from "../content/aeo/facts";
import { BLOG_POSTS } from "../content/blog";
import { resourceCategoryOf, resourceRedirects } from "../content/resources";
import { buildBlogPostJsonLd } from "../lib/public/json-ld";
import { blogPostMetadata, contentPageMetadata } from "../lib/public/seo-metadata";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildWebAppManifest } from "../lib/public/web-app-manifest";
import { siteConfig } from "../lib/public/config";
import { HOME_FAQS } from "../lib/public/home-faqs";

test("seo registry includes priority resources and compare pages", () => {
  const paths = new Set(ALL_CONTENT_PAGES.map((page) => page.path));
  const sitemap = new Set(buildSitemapEntries().map((entry) => entry.path));
  assert.ok(sitemap.has("/guides/see-plan-usage-and-waste"));
  assert.ok(sitemap.has("/guides/see-team-ai-coding-usage"));
  assert.ok(sitemap.has("/guides/open-source-wakatime-alternative-for-ai-coding"));
  assert.ok(paths.has("/compare/wakatime"));
  assert.ok(paths.has("/compare/codexbar"));
  assert.ok(paths.has("/compare/ccusage"));
  assert.ok(paths.has("/compare/junction-panel"));
  assert.ok(paths.has("/compare/engineering-intelligence"));
  assert.ok(paths.has("/solutions/ai-coding-observability-for-teams"));
  assert.ok(paths.has("/solutions/ai-coding-spend-management"));
  assert.ok(paths.has("/solutions/ai-coding-seat-utilization"));
  assert.ok(paths.has("/solutions/ai-coding-plan-usage"));
  assert.ok(paths.has("/for/cursor"));
  assert.ok(paths.has("/for/claude-code"));
  assert.ok(paths.has("/privacy"));
  assert.ok(paths.has("/terms"));
  assert.ok(paths.has("/gdpr"));
  assert.ok(paths.has("/security"));
  assert.ok(paths.has("/subprocessors"));
  assert.ok(paths.has("/dpa"));
});

test("homepage keeps brand messaging while CodexBar for Windows stays in SEO surfaces", () => {
  assert.equal(siteConfig.seoTitle, "UseJunction — AI Coding Spend & Usage for Claude, Cursor & Codex");
  assert.ok(siteConfig.seoTitle.length <= 65, "title gets cut off in search results");
  // Meta, OG, manifest and JSON-LD descriptions follow the homepage hero.
  assert.match(siteConfig.description, /^See where your team's AI coding spend goes/);
  assert.match(siteConfig.description, /not Junction Panel/i);
  assert.doesNotMatch(siteConfig.description, /CodexBar for Windows/);

  const keywords = siteConfig.homeSeoKeywords;
  assert.ok(keywords.some((keyword) => /CodexBar for Windows/.test(keyword)));

  const faq = HOME_FAQS.find((item) => /CodexBar for Windows/.test(item.question));
  assert.ok(faq);
  assert.match(faq!.answer, /supports Windows/i);
  assert.match(faq!.answer, /team-focused alternative/i);

  const graph = buildHomeJsonLd();
  const software = graph.find((node) => node["@type"] === "SoftwareApplication");
  const organization = graph.find((node) => node["@type"] === "Organization");
  assert.match(String(software?.operatingSystem), /Windows/);
  assert.ok(
    (organization?.knowsAbout as string[] | undefined)?.some((topic) =>
      /CodexBar for Windows/.test(topic),
    ),
  );

  const homeSitemapEntry = buildSitemapEntries().find((entry) => entry.path === "/");
  assert.equal(homeSitemapEntry?.lastModified, "2026-11-12");

  const appManifest = buildWebAppManifest();
  assert.equal(appManifest.start_url, "/");
  assert.doesNotMatch(String(appManifest.description), /CodexBar for Windows/);
  assert.ok(!(appManifest.shortcuts ?? []).some((shortcut) => shortcut.url === "/compare/codexbar"));
});

test("all SUPPORTED_TOOLS-adjacent /for pages are published", () => {
  const paths = new Set(ALL_CONTENT_PAGES.map((page) => page.path));
  for (const slug of ["cursor", "antigravity", "claude-code", "codex", "github-copilot", "ollama", "continue", "cline", "roo-code", "opencode", "lm-studio"]) {
    assert.ok(paths.has(`/for/${slug}`), `missing /for/${slug}`);
  }
});

test("content breadcrumbs place hub between home and page", () => {
  const page = ALL_CONTENT_PAGES.find((item) => item.path === "/compare/codexbar");
  assert.ok(page);
  const crumbs = contentBreadcrumbs(page!);
  assert.deepEqual(crumbs.map((crumb) => crumb.href), ["/", "/compare", undefined]);
  assert.equal(crumbs[crumbs.length - 1]?.label, page!.title);
});

test("sitemap includes home and content hubs", () => {
  const entries = buildSitemapEntries();
  const paths = entries.map((entry) => entry.path);
  assert.ok(paths.includes("/"));
  assert.ok(paths.includes("/resources"));
  assert.ok(paths.includes("/resources/claude"));
  assert.ok(!paths.includes("/guides"));
  assert.ok(!paths.includes("/blog"));
  // Posts stay at the URLs they were indexed at.
  assert.ok(paths.includes("/blog/check-claude-team-usage"));
  assert.ok(paths.includes("/guides/see-plan-usage-and-waste"));
  assert.ok(!paths.some((path) => /^\/resources\/[a-z]+\/[a-z0-9-]+$/.test(path)));
  assert.ok(paths.includes("/blog/what-is-ai-coding-observability"));
  assert.ok(paths.includes("/blog/ai-coding-observability-vs-jellyfish-dx-linearb"));
  assert.ok(paths.includes("/compare/engineering-intelligence"));
  assert.ok(paths.includes("/compare/junction-panel"));
  assert.ok(paths.includes("/solutions/ai-coding-observability-for-teams"));
  assert.ok(paths.includes("/solutions/ai-coding-spend-management"));
  assert.ok(paths.includes("/compare/codexbar"));
  assert.ok(paths.includes("/authors/dinuda-yaggahavita"));
  assert.ok(!paths.includes("/blog/visibility-before-control"));
  assert.ok(!paths.includes("/blog/stop-wasting-ai-coding-seats"));
  assert.ok(!paths.includes("/privacy"));
  assert.ok(!paths.includes("/terms"));
  assert.ok(!paths.includes("/for/antigravity"));
  assert.ok(!paths.includes("/for/cursor"));
  assert.ok(!paths.includes("/for/claude-code"));
  assert.equal(entries[0]?.priority, 1);
});

test("indexability metadata keeps legal and thin tool pages out of search", () => {
  const privacy = ALL_CONTENT_PAGES.find((page) => page.path === "/privacy");
  const cursor = ALL_CONTENT_PAGES.find((page) => page.path === "/for/cursor");
  const antigravity = ALL_CONTENT_PAGES.find((page) => page.path === "/for/antigravity");
  assert.ok(privacy && cursor && antigravity);
  assert.deepEqual(contentPageMetadata(privacy!).robots, { index: false, follow: true });
  assert.deepEqual(contentPageMetadata(cursor!).robots, { index: false, follow: true });
  assert.deepEqual(contentPageMetadata(antigravity!).robots, { index: false, follow: true });
});

test("llms.txt includes cite paths and non-claims", () => {
  const text = buildLlmsTxt(false);
  assert.match(text, /UseJunction/);
  assert.match(text, /not a WakaTime-style/i);
  assert.match(text, /not Junction Panel/i);
  assert.match(text, /junctionpanel\.dev/);
  assert.match(text, /compare\/junction-panel/);
  assert.match(text, /CodexBar for Windows/);
  assert.match(text, /canonical page.*https:\/\/usejunction\.dev\//i);
  for (const path of AEO_CITE_PATHS) {
    assert.match(text, new RegExp(path.replace(/\//g, "\\/")));
  }
  assert.match(text, /llms-full\.txt/);
});

test("the team AI spend guide targets \"track\" and replaces the spend post Google never showed", () => {
  const howTo = "/guides/track-ai-team-spend";
  const old = "/blog/see-my-teams-ai-spend";
  const guide = BLOG_POSTS.find((post) => post.path === howTo);
  assert.ok(guide);
  // People search "how to track ai team spend"; the old post never used the word (Search Console, 2026-12-11).
  const meta = blogPostMetadata(guide);
  const title = typeof meta.title === "object" && meta.title && "absolute" in meta.title ? meta.title.absolute : String(meta.title);
  assert.match(title, /^How to Track Your Team’s AI Spend/);
  assert.ok(title.length <= 60, title);
  assert.match(guide.description, /^Track your team’s AI spend/);
  assert.equal(guide.primaryKeyword, "how to track AI team spend");
  assert.equal(guide.steps?.title, "How do you track your team’s AI spend?");
  // The OpenAI and Anthropic connectors (Settings → Integrations) read API spend, so the guide covers API keys too.
  assert.match(guide.conversion!.gap.body.map((part) => part.text).join(""), /OpenAI and Anthropic API spend/);

  // The old URL is gone from the site and sends readers and crawlers to the guide.
  assert.ok(!BLOG_POSTS.some((post) => post.path === old));
  const sitemap = buildSitemapEntries().map((entry) => entry.path);
  assert.ok(sitemap.includes(howTo));
  assert.ok(!sitemap.includes(old));
  assert.deepEqual(resourceRedirects().find((redirect) => redirect.source === old), { source: old, destination: howTo, permanent: true });

  // Answer engines and the pages that get search clicks point at it.
  assert.match(buildLlmsTxt(false), /track a team's AI spend.*guides\/track-ai-team-spend/);
  assert.ok((AEO_CITE_PATHS as readonly string[]).includes(howTo));
  const linking = ALL_CONTENT_PAGES.filter((page) => page.relatedPaths.includes(howTo)).map((page) => page.path);
  assert.ok(linking.includes("/solutions/ai-coding-spend-management"));
  for (const tool of ["/for/cursor", "/for/claude-code"]) assert.ok(linking.includes(tool), tool);
  for (const slug of ["check-claude-team-usage", "claude-premium-vs-standard-seat", "change-claude-team-seat", "claude-enterprise-analytics-api"]) {
    const post = BLOG_POSTS.find((item) => item.slug === slug);
    // Within the first three resource links, the ones "More resources" shows.
    const shown = post!.relatedPaths.filter((item) => BLOG_POSTS.some((other) => other.path === item)).slice(0, 3);
    assert.ok(shown.includes(howTo), slug);
  }
  const here = path.dirname(fileURLToPath(import.meta.url));
  const home = readFileSync(path.join(here, "..", "components", "public", "home-work.tsx"), "utf8");
  assert.match(home, /href="\/guides\/track-ai-team-spend"[^>]*>\s*Track your team’s AI spend\s*</);
});

test("llms-full.txt includes page summaries", () => {
  const text = buildLlmsTxt(true);
  assert.match(text, /How to See AI Coding Plan Usage/);
  assert.match(text, /What Is AI Coding Observability/);
  assert.match(text, /AI Coding Observability vs Jellyfish/);
  assert.ok(text.length > buildLlmsTxt(false).length);
});

test("native blog exposes canonical founder-authored posts", () => {
  assert.equal(BLOG_POSTS.length, 15);
  const flagship = BLOG_POSTS.find((post) => post.path === "/blog/ai-coding-observability-vs-jellyfish-dx-linearb");
  assert.ok(flagship);
  assert.equal(flagship!.author.name, "Dinuda Yaggahavita");
  assert.notEqual(flagship!.publishedAt, "");
  assert.equal(flagship!.socialImage.width, 1200);
  assert.equal(flagship!.socialImage.height, 630);
  assert.ok(flagship!.faq?.length);
  const graph = buildBlogPostJsonLd(flagship!);
  const article = graph.find((node) => node["@type"] === "BlogPosting");
  assert.ok(article);
  assert.equal((article!.author as { name: string }).name, "Dinuda Yaggahavita");
  assert.equal(article!.datePublished, "2026-07-25");
  assert.ok(graph.some((node) => node["@type"] === "FAQPage"));

  const original = BLOG_POSTS.find((post) => post.path === "/blog/what-is-ai-coding-observability");
  assert.ok(original);

  const codexbar = BLOG_POSTS.find((post) => post.path === "/blog/codexbar-for-teams");
  assert.ok(codexbar);
  assert.equal(codexbar!.primaryKeyword, "CodexBar for teams");
  assert.ok(buildSitemapEntries().some((entry) => entry.path === "/blog/codexbar-for-teams"));
});

test("every blog post ships answer-engine essentials", () => {
  for (const post of BLOG_POSTS) {
    assert.ok(post.takeaways.length >= 3, `${post.slug} needs at least 3 takeaways`);
    assert.ok(post.faq && post.faq.length >= 3, `${post.slug} needs at least 3 FAQs`);
    assert.equal(post.socialImage.width, 1200, `${post.slug} social image must be 1200x630`);
    assert.equal(post.socialImage.height, 630, `${post.slug} social image must be 1200x630`);
    assert.ok(post.heroImage.alt.length > 40, `${post.slug} cover needs descriptive alt text`);
    const article = buildBlogPostJsonLd(post).find((node) => node["@type"] === "BlogPosting");
    assert.equal(article?.articleSection, resourceCategoryOf(post.slug).label);
    // Resources are short walkthroughs: steps, the gap, tables and three questions.
    assert.ok(Number(article?.wordCount) > 150, `${post.slug} has ${article?.wordCount} words`);
  }
});

test("home JSON-LD includes FAQPage and unambiguous brand identity", () => {
  const graph = buildHomeJsonLd();
  const types = graph.map((node) => node["@type"]);
  const website = graph.find((node) => node["@type"] === "WebSite");
  const organization = graph.find((node) => node["@type"] === "Organization");
  const software = graph.find((node) => node["@type"] === "SoftwareApplication");
  const faq = graph.find((node) => node["@type"] === "FAQPage");
  assert.ok(types.includes("FAQPage"));
  assert.ok(types.includes("Organization"));
  assert.ok(types.includes("SoftwareApplication"));
  assert.deepEqual(website?.alternateName, ["usejunction", "Use Junction", "usejunction.dev"]);
  assert.deepEqual(organization?.sameAs, ["https://github.com/use-junction/usejunction"]);
  assert.match(String(website?.description), /Not Junction Panel/i);
  assert.match(String(software?.description), /usejunction\.dev/);
  assert.match(String(organization?.description), /not Junction Panel/i);
  const faqJson = JSON.stringify(faq);
  assert.match(faqJson, /Junction Panel/);
  assert.match(faqJson, /usejunction\.dev/);
  assert.equal(AEO_FACTS.privacyFirst, true);
  assert.equal(AEO_FACTS.workDetailOptional, true);
  assert.match(AEO_FACTS.notJunctionPanel, /usejunction\.dev/);
});

test("llms.txt cites a short brand-first path list", () => {
  assert.deepEqual([...AEO_CITE_PATHS], [
    "/",
    "/compare/junction-panel",
    "/solutions/ai-coding-spend-management",
    "/guides/track-ai-team-spend",
    "/solutions/ai-coding-seat-utilization",
    "/guides/see-plan-usage-and-waste",
    "/blog/what-is-ai-coding-observability",
    "/blog/check-claude-team-usage",
    "/guides/claude-premium-vs-standard-seat",
    "/guides/claude-team-usage-limits",
    "/blog/change-claude-team-seat",
  ]);
});

test("the team usage guide targets \"see my team's AI usage\" and the homepage links to it with those words", () => {
  const guide = BLOG_POSTS.find((post) => post.path === "/guides/see-team-ai-coding-usage");
  assert.ok(guide);
  const meta = blogPostMetadata(guide);
  const title = typeof meta.title === "object" && meta.title && "absolute" in meta.title ? meta.title.absolute : String(meta.title);
  // "AI usage" in the title, and the tools named so the search doesn't read as Microsoft Teams.
  assert.match(title, /Team’s AI Usage/);
  assert.match(title, /Claude Code.*Cursor.*Copilot/);
  assert.ok(title.length <= 60, title);
  assert.match(guide.title, /AI Usage/);
  assert.equal(guide.primaryKeyword, "see my team's AI usage");
  assert.match(guide.description, /^See your team’s AI usage/);
  assert.equal(guide.faq?.[0]?.question, "How do I see my team’s AI usage?");

  const here = path.dirname(fileURLToPath(import.meta.url));
  const story = readFileSync(path.join(here, "..", "components", "public", "home-story.tsx"), "utf8");
  assert.match(story, /href="\/guides\/see-team-ai-coding-usage"[^>]*>\s*See your team’s AI usage\s*</);
});
