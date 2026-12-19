import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "vitest";
import { BLOG_POSTS } from "../content/blog";
import { ALL_CONTENT_PAGES, buildSitemapEntries, getRelatedPages } from "../content/registry";
import { resourceCategoryOf } from "../content/resources";

const PATH = "/blog/codeburn-alternative-for-teams";
const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");

function codeburnPost() {
  const post = BLOG_POSTS.find((item) => item.path === PATH);
  assert.ok(post, `${PATH} is not published`);
  return post;
}

function tableRow(label: string): string[] {
  const table = codeburnPost().blocks.find((block) => block.type === "table");
  assert.ok(table && table.type === "table");
  const found = table.rows.find((cells) => cells[0] === label);
  assert.ok(found, `no "${label}" row`);
  return found;
}

test("the CodeBurn post is a resource, in the sitemap, and the only page on the topic", () => {
  const post = codeburnPost();
  assert.equal(resourceCategoryOf(post.slug).slug, "spend");
  assert.ok(buildSitemapEntries().some((entry) => entry.path === PATH), "not in the sitemap");
  // A comparison is written as a post. The table-only page it replaced must not come back beside it.
  assert.ok(!ALL_CONTENT_PAGES.some((page) => page.path === "/compare/codeburn"));
});

test("the CodeBurn post targets the searches people make, not the one they don't", () => {
  const post = codeburnPost();
  // Autocomplete offers "codeburn alternative". "codeburn for teams" has no measurable volume
  // (Google Trends, 2026-12-17), so it rides along in the keywords and one question.
  assert.equal(post.primaryKeyword, "CodeBurn alternative");
  assert.ok(post.secondaryKeywords?.includes("CodeBurn for teams"));
  assert.match(post.title, /^CodeBurn Alternative for Teams/);
  assert.match(post.seoTitle ?? "", /^CodeBurn Alternative for Teams/);
  assert.match(post.path, /codeburn-alternative-for-teams$/);

  const questions = (post.faq ?? []).map((item) => item.question).join("\n");
  assert.match(questions, /Is there a CodeBurn for teams\?/);
  assert.match(questions, /Claude Code spend for a whole team/);
});

test("the CodeBurn post shows the reader CodeBurn first, then the one thing it can't show", () => {
  const post = codeburnPost();
  const steps = post.steps?.items ?? [];
  // The steps are how far CodeBurn itself goes for a team, with its real commands.
  const commands = steps.flatMap((step) => step.body.filter((part) => part.strong).map((part) => part.text));
  assert.deepEqual(commands, ["npx codeburn", "codeburn share --pair", "codeburn devices add", "codeburn export -f json"]);

  // Two real screens: CodeBurn's own terminal on step 1, and ours where CodeBurn runs out.
  assert.match(steps[0]?.image?.src ?? "", /codeburn-terminal\.webp$/);
  assert.match(steps[0]?.image?.alt ?? "", /from its README/);
  const gap = post.conversion?.gap;
  assert.match(gap?.image?.src ?? "", /work\.webp$/);
  assert.equal(post.heroImage, gap?.image);
  for (const image of [steps[0]!.image!, gap!.image!, post.card, post.socialImage]) {
    assert.ok(existsSync(path.join(publicDir, image.src)), image.src);
  }

  // The gap is a loss with a number in it, and the numbers are the ones in the screenshot.
  const gapText = gap!.body.map((part) => part.text).join("");
  assert.match(gapText, /\$1,109/);
  assert.match(gapText, /\$171/);
  assert.match(gapText, /example team/);
  assert.match(gap!.image!.alt, /\$1,109\.01/);
  assert.match(gap!.image!.alt, /\$171\.46/);
});

test("what CodeBurn does better is one table row each, not a section", () => {
  const post = codeburnPost();
  assert.match(tableRow("Tools it reads")[1]!, /^42$/);
  assert.match(tableRow("Tools it reads")[2]!, /^9\b/);
  assert.deepEqual(tableRow("Finds wasted tokens").slice(1), ["Yes, with codeburn optimize", "No"]);
  assert.match(tableRow("Price")[1]!, /CLI free and MIT/);
  // Cost per pull request is no longer ours alone (CodeBurn Teams pitches it), so the table leads on
  // what a team can use today and on each person's plan limits and seats.
  assert.match(tableRow("Plan limits and seats")[2]!, /Everyone’s limits/);

  // One heading, one table, and nothing else between the ask and the questions.
  assert.deepEqual(post.blocks.map((block) => block.type), ["heading", "table"]);
  // No claims we have not measured: nobody has run the two side by side.
  assert.doesNotMatch(JSON.stringify(post), /matched exactly|numbers match|drop-in/i);
});

test("the CodeBurn post doesn't say CodeBurn has no team product: it has a paid Teams beta", () => {
  const post = codeburnPost();
  // Maintainer, Discussion #668 (2026-09-14): "The CLI stays free; Teams is the paid part". codeburn.app/teams
  // is a beta sign-up. Answer engines quote FAQ answers, so a "no team plan" line would be repeated as fact.
  const text = JSON.stringify(post);
  assert.doesNotMatch(text, /no team (plan|mode)|no paid tier|no paid plan/i);
  const answer = post.faq?.find((item) => item.question === "Is there a CodeBurn for teams?")?.answer ?? "";
  assert.match(answer, /^Not yet\. CodeBurn Teams is a paid tier in beta/);
  assert.match(tableRow("A team view")[1]!, /beta/);
  assert.match(post.answer, /CodeBurn Teams/);
});

test("the CodeBurn post links to live pages, and the other CLI comparisons link to it", () => {
  const post = codeburnPost();
  assert.equal(getRelatedPages(post).length, post.relatedPaths.length, "a related path does not resolve");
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
    assert.ok(guide.secondaryKeywords?.includes(phrase), phrase);
  }
  const questions = (guide.faq ?? []).map((item) => item.question);
  // The walkthrough template allows six questions, so usage and spend share one.
  assert.ok(questions.some((question) => /Claude Code usage and spend for my whole team/.test(question)), questions.join(" | "));
  assert.ok(questions.some((question) => /Codex usage for my team/.test(question)), questions.join(" | "));
  // The question the guide ranks for stays first.
  assert.equal(questions[0], "How do I see my team’s AI usage?");
});

test("answer engines can tie the CodeBurn post to the right product and quote a short answer", async () => {
  const { buildBlogPostJsonLd } = await import("../lib/public/json-ld");
  const { buildLlmsTxt } = await import("../lib/public/llms-txt");
  const post = codeburnPost();

  // CodeBurn is named as software with its own site, not as a bare keyword. There is an unrelated
  // "CodeBurn" security tool on SourceForge.
  const graph = buildBlogPostJsonLd(post) as Record<string, unknown>[];
  const article = graph.find((node) => node["@type"] === "BlogPosting") as { mentions: Record<string, unknown>[] };
  const codeburn = article.mentions.filter((item) => item.name === "CodeBurn");
  assert.equal(codeburn.length, 1, "CodeBurn is mentioned once");
  assert.equal(codeburn[0]?.["@type"], "SoftwareApplication");
  assert.equal(codeburn[0]?.url, "https://codeburn.app");
  assert.ok((codeburn[0]?.sameAs as string[]).includes("https://github.com/getagentseal/codeburn"));
  // The other topics stay plain.
  assert.ok(article.mentions.some((item) => item.name === "Claude Code" && item["@type"] === "Thing"));

  // The FAQ answers what people ask about CodeBurn, and the FAQPage markup carries it.
  const faq = graph.find((node) => node["@type"] === "FAQPage") as { mainEntity: { name: string }[] };
  const questions = faq.mainEntity.map((item) => item.name);
  for (const question of ["Is there a CodeBurn for teams?", "Is CodeBurn free?", "What is a CodeBurn alternative for teams?"]) {
    assert.ok(questions.includes(question), question);
  }
  assert.ok(post.secondaryKeywords?.includes("CodeBurn Teams"));

  // llms.txt has one short line with the same facts and a link to the post.
  const llms = buildLlmsTxt(false);
  const line = llms.split("\n").find((item) => item.startsWith("- CodeBurn for teams: "));
  assert.ok(line, "no CodeBurn line in llms.txt");
  assert.match(line!, /CodeBurn Teams, is in beta sign-up/);
  assert.match(line!, /https:\/\/usejunction\.dev\/blog\/codeburn-alternative-for-teams/);
  assert.doesNotMatch(line!, /no team plan|no paid tier/i);
});

test("posts a CodeBurn reader would come from link to it", () => {
  for (const from of ["/blog/codexbar-for-teams", "/guides/see-team-ai-coding-usage"]) {
    const post = BLOG_POSTS.find((item) => item.path === from);
    assert.ok(post?.relatedPaths.includes(PATH), `${from} does not link to ${PATH}`);
  }
});
