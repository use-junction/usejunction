import { BLOG_POSTS } from "@/content/blog";
import { RESOURCE_CATEGORIES, RESOURCE_ENTRIES, resourceCategoryOf, type ResourceCategory, type ResourceCategorySlug } from "@/content/resources";
import type { BlogImage, BlogPost } from "@/content/types";

/** One card on /resources, with what the card needs to show it. */
export type ResourceItem = {
  slug: string;
  path: string;
  title: string;
  description: string;
  category: ResourceCategory;
  /** A crop of one of the post's own screenshots. */
  image: BlogImage;
  /** First published. The list is sorted by it, newest first, so new posts lead. */
  publishedAt: string;
  updatedAt: string;
};

function toItem(post: BlogPost): ResourceItem {
  return {
    slug: post.slug,
    path: post.path,
    title: post.title,
    description: post.description,
    category: resourceCategoryOf(post.slug),
    image: post.card,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
  };
}

/** Newest posts first (by publish date, then last update). Pass a category to list only that one. */
export function resourceItems(category?: ResourceCategorySlug): ResourceItem[] {
  return BLOG_POSTS.map(toItem)
    .filter((item) => !category || item.category.slug === category)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title));
}

/** The post at /<section>/<slug> (/blog/... or /guides/...), or undefined when the pair doesn't match. */
export function findResource(section: string, slug: string): BlogPost | undefined {
  const entry = RESOURCE_ENTRIES.find((item) => item.slug === slug);
  return entry?.section === section ? BLOG_POSTS.find((post) => post.slug === slug) : undefined;
}

/** Slugs served under one section, for generateStaticParams. */
export function resourceParams(section: "blog" | "guides"): { slug: string }[] {
  return RESOURCE_ENTRIES.filter((entry) => entry.section === section).map((entry) => ({ slug: entry.slug }));
}

export function resourceCategoryCounts(): { category: ResourceCategory; count: number }[] {
  const items = resourceItems();
  return RESOURCE_CATEGORIES.map((category) => ({ category, count: items.filter((item) => item.category.slug === category.slug).length }));
}
