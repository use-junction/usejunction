import assert from "node:assert/strict";
import { test } from "vitest";
import { BLOG_POSTS } from "../content/blog";
import { COMPARE_PAGES, compareCcusage } from "../content/compare";
import { ALL_CONTENT_PAGES, buildSitemapEntries, getRelatedPages } from "../content/registry";
import { HOME_TERMINAL_COMMAND } from "../lib/public/home-cta";
import { contentPageMetadata } from "../lib/public/seo-metadata";

const PATH = "/compare/codeburn";

function codeburnPage() {
  const page = ALL_CONTENT_PAGES.find((item) => item.path === PATH);
  assert.ok(page, `${PATH} is not published`);
  return page;
}

function row(feature: string) {
  const found = codeburnPage().compareRows?.find((entry) => entry.feature === feature);
  assert.ok(found, `no "${feature}" row`);
  return found;
}

test("the CodeBurn comparison is published, indexable and in the sitemap and compare hub", () => {
  const page = codeburnPage();
  assert.equal(page.kind, "compare");
  assert.equal(page.compareOtherName, "CodeBurn");
  assert.ok(COMPARE_PAGES.includes(page), "not listed on /compare");
  assert.ok(buildSitemapEntries().some((entry) => entry.path === PATH), "not in the sitemap");
  assert.deepEqual(contentPageMetadata(page).robots, { index: true, follow: true });

  // Search results cut titles near 60 characters and descriptions near 160.
  assert.ok(page.title.length <= 60, `${page.title.length}: ${page.title}`);
  assert.ok(page.description.length <= 160, `${page.description.length}: ${page.description}`);
});

test("the CodeBurn comparison targets the searches people make, not the one they don't", () => {
  const page = codeburnPage();
  // Autocomplete offers "codeburn alternative". "codeburn for teams" has no measurable volume
  // (Google Trends, 2026-12-17), so it rides along as a secondary phrase.
  assert.equal(page.primaryKeyword, "CodeBurn alternative");
  for (const phrase of ["UseJunction vs CodeBurn", "CodeBurn for teams"]) {
    assert.ok(page.secondaryKeywords.includes(phrase), phrase);
  }
  assert.match(page.title, /CodeBurn Alternative for Teams/);
  assert.match(page.title, /UseJunction vs CodeBurn/);

  // The team phrases with volume are answered on the page in those words.
  const questions = page.faq.map((item) => item.question).join("\n");
  assert.match(questions, /CodeBurn for (a team|teams)/i);
  assert.match(questions, /Claude Code spend/i);
});

test("the CodeBurn comparison says where CodeBurn is ahead", () => {
  const page = codeburnPage();
  const text = JSON.stringify(page);

  assert.equal(row("How you run it").usejunction, HOME_TERMINAL_COMMAND);
  assert.equal(row("How you run it").other, "npx codeburn");

  // CodeBurn reads far more tools; the page must not hide that.
  assert.match(row("Tools read from local logs").other, /42/);
  // One list of our own sources, the same on both CLI comparison pages.
  const ccusageTools = compareCcusage.compareRows?.find((entry) => entry.feature === "Tools read from local logs");
  assert.equal(row("Tools read from local logs").usejunction, ccusageTools?.usejunction);

  assert.match(text, /MIT/);
  assert.match(text, /no paid tier/i);
  assert.match(page.answer, /CodeBurn reads more tools/);
  assert.ok(page.sections.some((section) => section.heading === "Pick CodeBurn when"));
  assert.ok(page.sections.some((section) => section.heading === "Pick UseJunction when"));

  // No claims we have not measured: we have not run the two side by side.
  assert.doesNotMatch(text, /matched exactly|numbers match/i);
  const dropIn = page.faq.find((item) => /drop-in replacement for CodeBurn/.test(item.question));
  assert.match(dropIn?.answer ?? "", /^No\./);
  // Per-PR cost is not unique to us: CodeBurn has it on one machine.
  assert.match(row("Cost by pull request").other, /one machine|your own/i);
});

test("the CodeBurn comparison links to live pages, and the other CLI comparisons link to it", () => {
  const page = codeburnPage();
  assert.equal(getRelatedPages(page).length, page.relatedPaths.length, "a related path does not resolve");
  for (const related of ["/compare/ccusage", "/guides/see-team-ai-coding-usage"]) {
    assert.ok(page.relatedPaths.includes(related), related);
  }
  for (const from of ["/compare/ccusage", "/compare/codexbar"]) {
    const other = ALL_CONTENT_PAGES.find((item) => item.path === from);
    assert.ok(other?.relatedPaths.includes(PATH), `${from} does not link to ${PATH}`);
  }
});

test("the team usage guide answers the team searches that have volume", () => {
  const guide = BLOG_POSTS.find((post) => post.path === "/guides/see-team-ai-coding-usage");
  assert.ok(guide);
  // Sized on 2026-12-17: codex team usage, claude code team usage and claude code spend
  // each get a few hundred searches a month, and none was on the site.
  for (const phrase of ["Claude Code team usage", "Codex team usage", "Claude Code spend"]) {
    assert.ok(guide.secondaryKeywords.includes(phrase), phrase);
  }
  const questions = (guide.faq ?? []).map((item) => item.question);
  // The walkthrough template allows six questions, so usage and spend share one.
  assert.ok(questions.some((question) => /Claude Code usage and spend for my whole team/.test(question)), questions.join(" | "));
  assert.ok(questions.some((question) => /Codex usage for my team/.test(question)), questions.join(" | "));
  // The question the guide ranks for stays first.
  assert.equal(questions[0], "How do I see my team’s AI usage?");
});
