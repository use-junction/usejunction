// @vitest-environment happy-dom

import { existsSync } from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { BlogArticle } from "@/components/public/blog-article";
import { BLOG_POSTS } from "@/content/blog";
import { CHECK_CLAUDE_TEAM_USAGE_POST as post } from "@/content/blog/check-claude-team-usage";
import type { BlogInline } from "@/content/types";
import { installLinkEmail } from "@/lib/public/blog-leads";
import { buildBlogPostJsonLd } from "@/lib/public/json-ld";
import "../setup/component";

vi.mock("next/image", () => ({ default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} /> }));

const root = path.resolve(__dirname, "../..");

beforeEach(() => {
  window.history.replaceState(null, "", post.path);
});

const article = () => document.querySelector("article")!;

test("the post is four steps, the gap, one ask and a command for a reader on their own", () => {
  // The steps start right under the byline, with no summary line in between.
  expect(post.steps?.summary).toBeUndefined();
  expect(post.steps?.items.map((step) => step.id)).toEqual(["open-analytics", "who-is-active", "export-per-person", "spend-report"]);
  expect(post.conversion?.gap.title).toBe("None of this shows who’s hitting their limit.");
  expect(post.conversion?.team.link).toEqual({ label: "See my team’s limits", href: "/signup" });
  expect(post.conversion?.team.note).toMatch(/never prompts or code/);
  expect(post.conversion?.command?.value).toBe("npx usejunction@latest");
});

test("the post has no links in its text", () => {
  const inlines: BlogInline[] = [
    ...(post.steps?.items.flatMap((step) => step.body) ?? []),
    ...(post.conversion?.gap.body ?? []),
    ...post.blocks.flatMap((block) =>
      block.type === "paragraph" || block.type === "quote" ? block.content : block.type === "list" ? block.items.flat() : [],
    ),
  ];
  expect(inlines.filter((part) => part.href)).toEqual([]);
  expect(JSON.stringify(post)).not.toContain("uj-tool-accounts");
});

test("every image a blog post points at exists in public/", () => {
  for (const item of BLOG_POSTS) {
    const srcs = [
      item.heroImage.src,
      item.socialImage.src,
      ...item.blocks.flatMap((block) => (block.type === "image" ? [block.image.src] : [])),
      ...(item.steps?.items ?? []).flatMap((step) => (step.image ? [step.image.src] : [])),
      ...(item.conversion?.gap.image ? [item.conversion.gap.image.src] : []),
    ];
    for (const src of srcs) expect(existsSync(path.join(root, "public", src)), `${item.slug}: ${src}`).toBe(true);
  }
});

test("every step and every answer is on the page without opening anything", () => {
  render(<BlogArticle post={post} />);
  expect(article().querySelectorAll("details")).toHaveLength(0);

  const steps = [...article().querySelectorAll("ol > li")];
  expect(steps.map((step) => step.id)).toEqual(["open-analytics", "who-is-active", "export-per-person", "spend-report"]);
  expect(steps.map((step) => within(step as HTMLElement).getByRole("heading", { level: 3 }).textContent)).toEqual([
    "Open Analytics",
    "See who’s active",
    "Export Claude Code usage",
    "Export spend",
  ]);
  expect(screen.queryByText(/Initials \(bottom left\)/)).toBeNull();
  for (const item of post.faq!) expect(screen.getByText(item.answer)).toBeVisible();
});

test("the post sits under Resources › Claude, with every section listed under On this page", () => {
  render(<BlogArticle post={post} />);
  const trail = within(screen.getByRole("navigation", { name: "Breadcrumb" }));
  expect(trail.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/", "/resources", "/resources/claude"]);

  const links = within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole("link");
  expect(links.map((link) => link.textContent)).toEqual([
    "Open Analytics",
    "See who’s active",
    "Export Claude Code usage",
    "Export spend",
    "None of this shows who’s hitting their limit.",
    "Should each person get a Standard or Premium seat?",
    "What each admin shows",
    "How do I see usage per person?",
    "Where is Claude Code usage?",
    "Can admins see my Claude Code prompts?",
    "What doesn’t the Team plan show?",
    "Not an admin? See your own usage",
    "On the Claude for Startups program?",
    "Questions",
  ]);
  // Every entry jumps to something that is on the page.
  for (const link of links) expect(document.getElementById(link.getAttribute("href")!.slice(1)), link.textContent ?? "").not.toBeNull();
});

test("the article's images are the four screenshots, each shown at its own size; more resources follow as cards", () => {
  render(<BlogArticle post={post} />);
  const shots = [...post.steps!.items.flatMap((step) => (step.image ? [step.image] : [])), post.conversion!.gap.image!];
  const labelled = within(article()).getAllByRole("img").map((img) => img.getAttribute("aria-label")).filter(Boolean);
  expect(labelled).toEqual(shots.map((shot) => shot.alt));
  // The author's photo is in the byline and the author box, decorative because the name sits next to it.
  expect(article().querySelectorAll('[role=img][aria-label=""]')).toHaveLength(2);
  // Never stretched past the text column, and never a 16:10 slide that shrinks the UI until it can't be read.
  for (const shot of shots) expect(shot.width, shot.src).toBeLessThanOrEqual(752);
  expect(new Set(shots.map((shot) => `${shot.width}x${shot.height}`)).size).toBe(shots.length);

  const more = screen.getByRole("heading", { level: 2, name: "More resources" }).closest("section")!;
  const rows = within(more as HTMLElement).getAllByRole("listitem");
  expect(rows).toHaveLength(3);
  for (const row of rows) expect(row.textContent).toMatch(/[A-Z][a-z]{2} \d{1,2}, \d{4}/);
  // Each card shows a screenshot, starting with the posts this one points readers to.
  expect(rows.map((row) => row.querySelector("[role=img]"))).not.toContain(null);
  const related = post.relatedPaths.filter((path) => BLOG_POSTS.some((item) => item.path === path));
  expect(rows.map((row) => row.querySelector("a")?.getAttribute("href"))).toEqual(related.slice(0, 3));
  expect(within(more as HTMLElement).queryAllByRole("link").some((link) => link.getAttribute("href") === post.path)).toBe(false);
});

test("the page has one ask: the same sign-up button after the steps and at the end, and nothing to fill in", () => {
  render(<BlogArticle post={post} />);
  const signUp = within(article()).getAllByRole("link", { name: /See my team’s limits/ });
  expect(signUp.map((link) => link.getAttribute("href"))).toEqual(["/signup", "/signup"]);
  expect(within(article()).queryByRole("link", { name: /Start free|Get started|View on GitHub/ })).toBeNull();

  // No forms, file drops or email fields until a reader on a phone asks for the link.
  expect(article().querySelectorAll("input, textarea, select, form")).toHaveLength(0);
  expect(screen.queryByText(/Drop a CSV|Send me your export|Key takeaways|Good to know/)).toBeNull();
});

test("the walkthrough stays short, and the reference sections the page ranked with stay below it", () => {
  render(<BlogArticle post={post} />);
  const words = (node: Element | null) => (node?.textContent ?? "").split(/\s+/).filter(Boolean).length;
  // What a reader sees first: the steps, the gap and the ask.
  const steps = article().querySelector("ol")!.closest("section")!;
  const gap = document.getElementById("gap-title")!.closest("section")!;
  expect(words(steps) + words(gap)).toBeLessThan(350);
  // After that, the full reference, so the page doesn't shrink from ~1,600 words to a stub.
  const posting = buildBlogPostJsonLd(post).find((node) => node["@type"] === "BlogPosting");
  expect(Number(posting?.wordCount)).toBeGreaterThan(800);
  const body = [...article().children].filter((node) => !node.matches("h1, a, nav") && !node.querySelector("[rel=author]"));
  expect(Math.abs(Number(posting?.wordCount) - body.map((node) => words(node)).reduce((a, b) => a + b, 0))).toBeLessThan(120);
});

// What the live page at /blog/check-claude-team-usage ranks with. Changing any of these risks its position.
test("the SEO the live page ranks with is unchanged: URL, title, description, question headings, FAQ", () => {
  expect(post.path).toBe("/blog/check-claude-team-usage");
  expect(post.title).toBe("How to Check Your Team’s Usage in Claude Admin (and Pick the Right Seat for Each Person)");
  expect(post.description).toBe(
    "Where Claude Team and Enterprise admins find usage analytics, how to export the per-person spend report, what the Team plan won’t show you, and how to decide between Standard and Premium seats.",
  );
  expect(post.primaryKeyword).toBe("check team usage claude admin");
  expect(post.publishedAt).toBe("2026-10-20");
  render(<BlogArticle post={post} />);
  const h2 = within(article()).getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
  for (const heading of [
    "Where is team usage in the Claude admin?",
    "How do I see usage per person?",
    "Where is Claude Code usage?",
    "What doesn’t the Team plan show?",
    "Should each person get a Standard or Premium seat?",
    "On the Claude for Startups program?",
  ]) expect(h2).toContain(heading);
  const faq = buildBlogPostJsonLd(post).find((node) => node["@type"] === "FAQPage")?.mainEntity as { name: string }[];
  expect(faq.map((item) => item.name)).toEqual([
    "Where do I see team usage in Claude?",
    "Can I see how much each person on my Claude Team plan uses?",
    "Why can’t I find Member analytics on my Team plan?",
    "Does the Claude Team plan have a usage API?",
    "How do I know if someone needs a Premium seat?",
    "How current is the data in Claude Analytics?",
  ]);
  for (const text of ["claude.ai/analytics/claude-code", "Export spend report", "Member analytics", "Export all users"]) {
    expect(article().textContent).toContain(text);
  }
});

test("on a phone, a reader can ask for the install link by email; the form is closed until tapped", async () => {
  const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
  render(<BlogArticle post={post} />);
  await userEvent.click(screen.getByRole("button", { name: "On your phone? Email me the link." }));
  await userEvent.type(screen.getByLabelText("Your email"), "owner@northwind.dev");
  await userEvent.click(screen.getByRole("button", { name: "Send" }));

  expect(await screen.findByText("Sent to owner@northwind.dev.")).toBeInTheDocument();
  expect(fetchSpy.mock.calls[0]?.[0]).toBe("/api/blog/install-link");
  expect(JSON.parse(String((fetchSpy.mock.calls[0]?.[1] as RequestInit).body))).toEqual({ email: "owner@northwind.dev", post: post.slug });
  fetchSpy.mockRestore();
});

test("the install email points at sign-up and the CLI", () => {
  const email = installLinkEmail();
  expect(email.text).toContain("npx usejunction@latest");
  expect(email.text).toMatch(/\/signup/);
});

test("the author's photo shows in the byline and the author box, and in structured data", () => {
  expect(post.author.image).toBe("/authors/dinuda-yaggahavita.webp");
  expect(existsSync(path.join(root, "public", post.author.image!))).toBe(true);
  const posting = buildBlogPostJsonLd(post).find((node) => node["@type"] === "BlogPosting");
  expect((posting?.author as { image?: string }).image).toMatch(/\/authors\/dinuda-yaggahavita\.webp$/);
});
