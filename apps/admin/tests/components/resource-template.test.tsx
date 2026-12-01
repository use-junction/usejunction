// @vitest-environment happy-dom

import { existsSync } from "node:fs";
import path from "node:path";
import { render, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { BlogArticle } from "@/components/public/blog-article";
import { BLOG_POSTS } from "@/content/blog";
import type { BlogInline } from "@/content/types";
import "../setup/component";

vi.mock("next/image", () => ({ default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} /> }));

const root = path.resolve(__dirname, "../..");
const inlines = (post: (typeof BLOG_POSTS)[number]): BlogInline[] => [
  ...(post.steps?.items.flatMap((step) => step.body) ?? []),
  ...(post.conversion?.gap.body ?? []),
  ...post.blocks.flatMap((block) => (block.type === "paragraph" || block.type === "quote" ? block.content : block.type === "list" ? block.items.flat() : [])),
];

// Every resource is built like "How to check your team's usage in Claude Admin".
test.each(BLOG_POSTS.map((post) => [post.slug, post] as const))("%s follows the walkthrough template", (_slug, post) => {
  // Three to five numbered steps, each a line or two, most with a real screenshot.
  const steps = post.steps?.items ?? [];
  expect(steps.length).toBeGreaterThanOrEqual(3);
  expect(steps.length).toBeLessThanOrEqual(5);
  for (const step of steps) expect(step.body.map((part) => part.text).join("").split(/\s+/).length, step.id).toBeLessThanOrEqual(30);
  const images = [...steps.flatMap((step) => (step.image ? [step.image] : [])), ...(post.conversion?.gap.image ? [post.conversion.gap.image] : [])];
  expect(images.length, "screenshots").toBeGreaterThanOrEqual(1);
  for (const image of [...images, post.card]) expect(existsSync(path.join(root, "public", image.src)), image.src).toBe(true);
  for (const image of images) expect(image.width, image.src).toBeLessThanOrEqual(752);

  // Then the gap, one sign-up ask, and a line for someone on their own.
  expect(post.conversion?.gap.title).toBeTruthy();
  expect(post.conversion?.team.link.href).toBe("/signup");
  expect(post.cta?.primary.href).toBe("/signup");
  expect(post.cta?.body).toBeUndefined();
  expect(post.conversion?.command?.value).toBe("npx usejunction@latest");

  // Then decision tables first, and short questions. Reference sections (a post that already ranks keeps the
  // ones it ranked with) may follow the first table, never come before it. No links inside the text.
  expect(post.blocks.some((block) => block.type === "table")).toBe(true);
  const firstTable = post.blocks.findIndex((block) => block.type === "table");
  expect(post.blocks.slice(0, firstTable).every((block) => block.type === "heading")).toBe(true);
  expect(post.faq!.length).toBeGreaterThanOrEqual(3);
  expect(post.faq!.length).toBeLessThanOrEqual(6);
  // Short answers. Posts that already rank keep their live FAQ wording, the longest of which is 49 words.
  for (const item of post.faq!) expect(item.answer.split(/\s+/).length, item.question).toBeLessThanOrEqual(50);
  expect(inlines(post).filter((part) => part.href)).toEqual([]);
  expect(post.readingMinutes).toBeLessThanOrEqual(5);

  // What the search result shows: a title Google doesn't cut off, and a snippet it doesn't either.
  // Posts that already get search traffic keep the title and description they rank with (seo-live-pages.test.ts).
  if (!["check-claude-team-usage", "claude-premium-vs-standard-seat", "claude-enterprise-analytics-api", "see-my-teams-ai-spend"].includes(post.slug)) {
    expect(post.seoTitle, "seoTitle").toBeTruthy();
    expect(post.seoTitle!.length, post.seoTitle).toBeLessThanOrEqual(60);
    expect(post.description.length, post.description).toBeLessThanOrEqual(160);
  }

  render(<BlogArticle post={post} />);
  const article = document.querySelector("article")!;
  expect(article.querySelectorAll("ol > li")).toHaveLength(steps.length);
  expect(within(article).getAllByRole("link", { name: post.conversion!.team.link.label }).map((link) => link.getAttribute("href"))).toEqual(["/signup", "/signup"]);
});
