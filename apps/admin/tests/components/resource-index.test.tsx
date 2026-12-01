// @vitest-environment happy-dom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { ResourceIndex } from "@/components/public/resource-index";
import { BLOG_POSTS } from "@/content/blog";
import { resourceItems } from "@/content/resource-items";
import { RESOURCE_CATEGORIES, resourceCategory } from "@/content/resources";
import "../setup/component";

vi.mock("next/image", () => ({ default: ({ src }: { src: string }) => <span role="img" data-src={src} /> }));

const main = () => document.querySelector("main")!;
const cards = () => [...main().querySelectorAll("ul > li")].filter((item) => item.querySelector("[role=img]"));
const cardLinks = () => cards().map((card) => card.querySelector("h2 a, h3 a")?.getAttribute("href"));

test("/resources shows every resource as a card with its own screenshot, newest published first", () => {
  render(<ResourceIndex />);
  expect(cardLinks()).toEqual(resourceItems().map((item) => item.path));
  expect(cardLinks()).toHaveLength(BLOG_POSTS.length);
  for (const card of cards()) {
    const src = card.querySelector("[role=img]")!.getAttribute("data-src")!;
    // A crop of the post's own screenshots, never a poster.
    expect(src).toMatch(/^\/blog\/[a-z0-9-]+\/card\.webp$/);
    expect(card.textContent).toMatch(/[A-Z][a-z]{2} \d{1,2}, \d{4}/);
  }
  const dates = [...main().querySelectorAll("time")].map((time) => time.getAttribute("datetime")!);
  expect(dates).toEqual([...dates].sort().reverse());
  // Posts published most recently lead, ahead of older posts that were only updated.
  const newest = BLOG_POSTS.map((post) => post.publishedAt).sort().reverse()[0];
  const leading = BLOG_POSTS.filter((post) => post.publishedAt === newest).map((post) => post.path);
  expect(cardLinks().slice(0, leading.length).sort()).toEqual(leading.sort());
});

test("a row of filters: All plus each topic, with counts, linking to the topic pages", () => {
  render(<ResourceIndex />);
  const filters = within(screen.getByRole("navigation", { name: "Filter by topic" })).getAllByRole("link");
  expect(filters.map((link) => link.getAttribute("href"))).toEqual(["/resources", ...RESOURCE_CATEGORIES.map((category) => `/resources/${category.slug}`)]);
  expect(filters[0]).toHaveAttribute("aria-current", "page");
  expect(filters[0].textContent).toBe(`All${BLOG_POSTS.length}`);
  for (const [index, category] of RESOURCE_CATEGORIES.entries()) {
    expect(filters[index + 1].textContent).toBe(`${category.label}${resourceItems(category.slug).length}`);
  }
});

test("typing in the search box narrows the cards, and clearing it brings them back", async () => {
  render(<ResourceIndex />);
  const search = screen.getByRole("searchbox", { name: "Search resources" });
  await userEvent.type(search, "cursor seats");
  const shown = cardLinks();
  expect(shown.length).toBeGreaterThan(0);
  expect(shown.length).toBeLessThan(BLOG_POSTS.length);
  expect(shown).toContain("/blog/ai-coding-observability-vs-jellyfish-dx-linearb");

  await userEvent.clear(search);
  await userEvent.type(search, "zzzz");
  expect(cardLinks()).toHaveLength(0);
  await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(cardLinks()).toHaveLength(BLOG_POSTS.length);
});

test("a topic page marks its filter and lists only its own resources, under a trail back to Resources", () => {
  const category = resourceCategory("claude")!;
  render(<ResourceIndex category={category} />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Claude resources");
  const trail = within(screen.getByRole("navigation", { name: "Breadcrumb" }));
  expect(trail.getByRole("link", { name: "Resources" }).getAttribute("href")).toBe("/resources");
  const active = within(screen.getByRole("navigation", { name: "Filter by topic" })).getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page");
  expect(active.map((link) => link.getAttribute("href"))).toEqual(["/resources/claude"]);
  expect(cardLinks()).toEqual(resourceItems("claude").map((item) => item.path));
  // Cards link to each post's own URL, which doesn't change with the category.
  expect(cardLinks()).toContain("/blog/check-claude-team-usage");
});

test("there is one sign-up link on the page", () => {
  render(<ResourceIndex />);
  expect(within(main()).getAllByRole("link", { name: /Start free/ }).map((link) => link.getAttribute("href"))).toEqual(["/signup"]);
});
