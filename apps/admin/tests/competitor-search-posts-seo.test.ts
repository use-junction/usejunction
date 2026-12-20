import assert from "node:assert/strict";
import { test } from "vitest";
import { AEO_FACTS } from "../content/aeo/facts";
import { BLOG_POSTS } from "../content/blog";
import { ALL_CONTENT_PAGES, getRelatedPages } from "../content/registry";
import { blogPostMetadata } from "../lib/public/seo-metadata";
import { buildBlogPostJsonLd } from "../lib/public/json-ld";
import { buildLlmsTxt } from "../lib/public/llms-txt";

// The six posts written from the 2026-12-19 search sizing (reports/blog-opportunities-competitor-search-2026-12-19.md).
// `question` is the autocomplete phrase each FAQ answers; `software` is what JSON-LD must name as a product;
// `from` are the pages that must link in, so no post is only reachable from the resources list.
const POSTS = [
  {
    path: "/guides/grok-build-usage-limits",
    question: "Where is the Grok Build usage dashboard?",
    software: { "Grok Build": "https://grok.com/product/build" },
    from: ["/guides/see-plan-usage-and-waste", "/guides/see-team-ai-coding-usage", "/blog/grok-build-vs-claude-code-vs-codex-pricing"],
    llms: "- Grok Build (formerly Cursor) usage and pricing: ",
  },
  {
    path: "/guides/copilot-ai-credits",
    question: "How do I convert Copilot AI credits to dollars?",
    software: { "GitHub Copilot": "https://github.com/features/copilot" },
    from: ["/blog/see-my-teams-ai-spend", "/guides/see-plan-usage-and-waste", "/blog/grok-build-vs-claude-code-vs-codex-pricing"],
    llms: "- GitHub Copilot AI credits: ",
  },
  {
    path: "/blog/what-is-tokenmaxxing",
    question: "What is a tokenmaxxing leaderboard?",
    software: {},
    from: ["/blog/what-is-ai-coding-observability", "/blog/ai-coding-observability-vs-jellyfish-dx-linearb", "/blog/codeburn-alternative-for-teams"],
    llms: "- Tokenmaxxing: ",
  },
  {
    path: "/blog/grok-build-vs-claude-code-vs-codex-pricing",
    question: "How much does Grok Build cost?",
    software: { "Grok Build": "https://grok.com/product/build", "Claude Code": "https://claude.com/product/claude-code", Codex: "https://openai.com/codex/" },
    from: ["/guides/claude-premium-vs-standard-seat", "/blog/see-my-teams-ai-spend", "/guides/grok-build-usage-limits"],
    llms: "- Grok Build (formerly Cursor) usage and pricing: ",
  },
  {
    path: "/blog/codexbar-for-windows",
    question: "What are the CodexBar alternatives on Windows?",
    software: { CodexBar: "https://codexbar.app", "Win-CodexBar": "https://github.com/nesszer/Win-CodexBar" },
    from: ["/blog/codexbar-for-teams", "/compare/codexbar"],
    llms: "- CodexBar for Windows: ",
  },
  {
    path: "/blog/litellm-alternative-claude-code-spend",
    question: "What are the LiteLLM alternatives?",
    software: { LiteLLM: "https://www.litellm.ai" },
    from: ["/compare/helicone", "/compare/portkey", "/blog/codeburn-alternative-for-teams"],
    llms: "- LiteLLM for Claude Code spend: ",
  },
] as const;

function postAt(path: string) {
  const post = BLOG_POSTS.find((item) => item.path === path);
  assert.ok(post, `${path} is not published`);
  return post;
}

function relatedPathsOf(path: string): string[] {
  const page = BLOG_POSTS.find((item) => item.path === path) ?? ALL_CONTENT_PAGES.find((item) => item.path === path);
  assert.ok(page, `${path} does not exist`);
  return page.relatedPaths;
}

test.each(POSTS)("$path names its products as software, not bare keywords", ({ path, software }) => {
  const post = postAt(path);
  const graph = buildBlogPostJsonLd(post) as Record<string, unknown>[];
  const article = graph.find((node) => node["@type"] === "BlogPosting") as { mentions: Record<string, unknown>[] };
  for (const [name, url] of Object.entries(software)) {
    const found = article.mentions.filter((item) => item.name === name);
    assert.equal(found.length, 1, `${name} is mentioned once`);
    assert.equal(found[0]?.["@type"], "SoftwareApplication");
    assert.equal(found[0]?.url, url);
  }
  // Topics that aren't products stay plain.
  const plain = post.topics.filter((name) => !(name in software));
  for (const name of plain) assert.ok(article.mentions.some((item) => item.name === name && item["@type"] === "Thing"), name);
});

test.each(POSTS)("$path answers the question people type, and the markup carries it", ({ path, question }) => {
  const post = postAt(path);
  const graph = buildBlogPostJsonLd(post) as Record<string, unknown>[];
  const faq = graph.find((node) => node["@type"] === "FAQPage") as { mainEntity: { name: string }[] };
  assert.ok(faq.mainEntity.some((item) => item.name === question), question);
  // The numbered steps go out as HowTo, one step each.
  const howTo = graph.find((node) => node["@type"] === "HowTo") as { step: unknown[] };
  assert.equal(howTo.step.length, post.steps!.items.length);
});

test.each(POSTS)("$path shows its search phrase in the title and description Google prints", ({ path }) => {
  const post = postAt(path);
  const meta = blogPostMetadata(post);
  const title = String(typeof meta.title === "object" && meta.title && "absolute" in meta.title ? meta.title.absolute : meta.title);
  // "grok build vs claude code" and "codexbar windows" are matched word by word: the title reads "… vs Claude Code vs Codex".
  const words = post.primaryKeyword.toLowerCase().split(" ");
  for (const word of words) assert.ok(title.toLowerCase().includes(word), `"${word}" is not in the title: ${title}`);
  const description = String(meta.description).toLowerCase();
  for (const word of words.filter((part) => part !== "vs")) assert.ok(description.includes(word), `"${word}" is not in the description`);
  assert.equal(meta.alternates?.canonical, `https://usejunction.dev${path}`);
});

test.each(POSTS)("$path is linked from the pages its readers come from", ({ path, from }) => {
  const post = postAt(path);
  assert.equal(getRelatedPages(post).length, post.relatedPaths.length, "a related path does not resolve");
  for (const source of from) assert.ok(relatedPathsOf(source).includes(path), `${source} does not link to ${path}`);
});

test.each(POSTS)("llms.txt has a short line that links to $path", ({ path, llms }) => {
  const line = buildLlmsTxt(false)
    .split("\n")
    .find((item) => item.startsWith(llms));
  assert.ok(line, `no "${llms}" line in llms.txt`);
  assert.ok(line.includes(`https://usejunction.dev${path}`), `the line does not link to ${path}`);
  // The full corpus carries the post's own answer.
  assert.ok(buildLlmsTxt(true).includes(postAt(path).answer));
});

test("the llms.txt lines repeat the posts' numbers, not new ones", () => {
  // Answer engines quote these lines. Each figure is one the post states, read at the vendor on 2026-12-19.
  assert.match(AEO_FACTS.grokBuild, /new name for Cursor, the AI code editor, since 30 November 2026/);
  assert.match(AEO_FACTS.grokBuild, /\$30, \$100 or \$200 a month/);
  assert.match(postAt("/blog/grok-build-vs-claude-code-vs-codex-pricing").answer, /\$30 a month for Grok Build/);
  assert.match(AEO_FACTS.copilotAiCredits, /worth \$0\.01/);
  assert.match(AEO_FACTS.copilotAiCredits, /1,900 credits per user a month and Enterprise 3,900/);
  assert.match(postAt("/guides/copilot-ai-credits").answer, /Business includes 1,900 per user and Enterprise 3,900/);
  // LiteLLM does work with Claude subscriptions; the line must not say a proxy can't see them.
  assert.doesNotMatch(AEO_FACTS.liteLlmClaudeCodeSpend, /miss(es)? subscription|can(no|')t see subscription/i);
  assert.match(AEO_FACTS.liteLlmClaudeCodeSpend, /not a LiteLLM replacement/);
  // The homepage stays the page for CodexBar for Windows team searches; the post is the answer to "is there one".
  assert.match(AEO_FACTS.codexBarWindows, /canonical page.*https:\/\/usejunction\.dev\/\./);
  assert.match(AEO_FACTS.codexBarWindows, /no official Windows build/);
});

// ---- Answer engines ------------------------------------------------------------------------------------------------

test.each(POSTS)("$path cites the pages its facts were read from, in markup only", async ({ path }) => {
  const post = postAt(path);
  assert.ok((post.sources?.length ?? 0) >= 4, "fewer than four sources");
  for (const source of post.sources!) assert.match(source.url, /^https:\/\/[^\s]+$/, source.name);
  const graph = buildBlogPostJsonLd(post) as Record<string, unknown>[];
  const article = graph.find((node) => node["@type"] === "BlogPosting") as { citation: { "@type": string; url: string }[] };
  assert.deepEqual(article.citation.map((item) => item.url), post.sources!.map((source) => source.url));
  assert.ok(article.citation.every((item) => item["@type"] === "WebPage"));
  // A sources line on the page was tried and removed: the article never reads this field.
  const { readFileSync } = await import("node:fs");
  assert.doesNotMatch(readFileSync(new URL("../components/public/blog-article.tsx", import.meta.url), "utf8"), /\.sources\b/);
});

test.each(POSTS)("every answer on $path can be quoted on its own", ({ path }) => {
  // An answer engine lifts one answer without its question. "It is open source…" says nothing about what "it" is.
  for (const item of postAt(path).faq ?? []) {
    assert.doesNotMatch(item.answer, /^(It|Its|They|Their|This|That|These|Those|There|Both|Mostly the)\b/, item.question);
    assert.ok(item.answer.split(/\s+/).length >= 12, `too thin to quote: ${item.question}`);
  }
});

test("the tokenmaxxing post carries its definition as a DefinedTerm", () => {
  const post = postAt("/blog/what-is-tokenmaxxing");
  const graph = buildBlogPostJsonLd(post) as Record<string, unknown>[];
  const article = graph.find((node) => node["@type"] === "BlogPosting") as { about: Record<string, string> };
  assert.equal(article.about["@type"], "DefinedTerm");
  assert.equal(article.about.name, "Tokenmaxxing");
  assert.match(article.about.description!, /^Tokenmaxxing is using as many AI tokens as possible/);
  // The same sentence opens the answer the page is summarised with.
  assert.ok(post.answer.startsWith("Tokenmaxxing is using as many AI tokens as possible"));
  // A post that defines nothing keeps a plain topic.
  const other = buildBlogPostJsonLd(postAt("/guides/copilot-ai-credits")) as Record<string, unknown>[];
  assert.equal((other.find((node) => node["@type"] === "BlogPosting") as { about: Record<string, string> }).about["@type"], "Thing");
});

test("how-to steps carry their screenshot, and products point at their encyclopedia entry", () => {
  const post = postAt("/blog/codexbar-for-windows");
  const graph = buildBlogPostJsonLd(post) as Record<string, unknown>[];
  const howTo = graph.find((node) => node["@type"] === "HowTo") as { step: { image?: string }[] };
  post.steps!.items.forEach((step, index) => {
    if (step.image) assert.match(howTo.step[index]!.image ?? "", new RegExp(`${step.image.src.replace(/[.]/g, "\\.")}$`));
    else assert.equal(howTo.step[index]!.image, undefined);
  });
  for (const [path, name, wiki] of [
    ["/guides/copilot-ai-credits", "GitHub Copilot", "https://en.wikipedia.org/wiki/GitHub_Copilot"],
    ["/blog/litellm-alternative-claude-code-spend", "LiteLLM", "https://en.wikipedia.org/wiki/LiteLLM"],
    ["/blog/grok-build-vs-claude-code-vs-codex-pricing", "Codex", "https://en.wikipedia.org/wiki/OpenAI_Codex"],
  ] as const) {
    assert.ok(postAt(path).software?.find((app) => app.name === name)?.sameAs?.includes(wiki), `${name} on ${path}`);
  }
});

test("robots.txt names the answer-engine crawlers and gives them the same rules as everyone", async () => {
  const { default: robots, ANSWER_ENGINE_CRAWLERS } = await import("../app/robots");
  const rules = robots().rules as { userAgent: string | string[]; allow: string[]; disallow: string[] }[];
  const [everyone, named] = rules;
  assert.equal(everyone!.userAgent, "*");
  for (const bot of ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended"]) {
    assert.ok((named!.userAgent as string[]).includes(bot), bot);
  }
  assert.deepEqual(named!.userAgent, [...ANSWER_ENGINE_CRAWLERS]);
  // A named group replaces "*" for that crawler, so it must repeat the private paths.
  assert.deepEqual(named!.disallow, everyone!.disallow);
  assert.deepEqual(named!.allow, everyone!.allow);
  assert.ok(named!.disallow.includes("/dashboard") && named!.disallow.includes("/api/"));
});

test("llms.txt lists every post as a link with its description", () => {
  const text = buildLlmsTxt(false);
  for (const post of BLOG_POSTS) {
    assert.ok(text.includes(`- [${post.title}](https://usejunction.dev${post.path}): ${post.description}`), post.path);
  }
  // The short brand-first list still comes first.
  assert.ok(text.indexOf("## Cite these pages first") < text.indexOf("## Guides and posts"));
});

test.each(POSTS)("llms-full.txt carries all of $path: steps, tables and questions", ({ path }) => {
  const post = postAt(path);
  const full = buildLlmsTxt(true);
  const start = full.indexOf(`### ${post.title}\n`);
  assert.ok(start >= 0);
  const next = full.indexOf("\n### ", start + 1);
  const section = full.slice(start, next === -1 ? undefined : next);
  assert.ok(section.includes(`- URL: https://usejunction.dev${path}`));
  assert.ok(section.includes(`- Updated: ${post.updatedAt}`));
  post.steps!.items.forEach((step, index) => assert.ok(section.includes(`${index + 1}. ${step.title}. `), step.id));
  for (const block of post.blocks) {
    if (block.type !== "table") continue;
    assert.ok(section.includes(`| ${block.columns.join(" | ")} |`), block.caption);
    for (const row of block.rows) assert.ok(section.includes(`| ${row.join(" | ")} |`), row[0]);
  }
  for (const item of post.faq!) assert.ok(section.includes(`Q: ${item.question}\nA: ${item.answer}`), item.question);
  // Plain text: no markup leaks in.
  assert.doesNotMatch(section, /<[a-z]+[ >]|\[object Object\]|undefined/);
});
