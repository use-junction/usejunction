import { BLOG_POSTS } from "@/content/blog";
import { COMPARE_PAGES } from "@/content/compare";
import { FOR_PAGES } from "@/content/for";
import { LEGAL_PAGES } from "@/content/legal";
import { SOLUTIONS } from "@/content/solutions";
import { RESOURCE_CATEGORIES, RESOURCES_PATH, resourceCategoryPath } from "@/content/resources";
import type { BlogPost, ContentPage, SitemapEntry } from "@/content/types";

export const ALL_CONTENT_PAGES: ContentPage[] = [
  ...SOLUTIONS,
  ...COMPARE_PAGES,
  ...FOR_PAGES,
  ...LEGAL_PAGES,
];

export function getContentByPath(path: string): ContentPage | undefined {
  return ALL_CONTENT_PAGES.find((page) => page.path === path);
}

export function getContentByKindAndSlug(
  kind: ContentPage["kind"],
  slug: string,
): ContentPage | undefined {
  return ALL_CONTENT_PAGES.find((page) => page.kind === kind && page.slug === slug);
}

/** Title and path for any public page or post, so related links can point at either. */
export function getLinkByPath(path: string): { path: string; title: string } | undefined {
  const found = getContentByPath(path) ?? BLOG_POSTS.find((post) => post.path === path);
  return found ? { path: found.path, title: found.title } : undefined;
}

export function getRelatedPages(page: { relatedPaths: string[] }): { path: string; title: string }[] {
  return page.relatedPaths.map(getLinkByPath).filter((item) => item !== undefined);
}

const HUB_BY_KIND: Record<ContentPage["kind"], { label: string; href: string } | null> = {
  compare: { label: "Compare", href: "/compare" },
  for: { label: "For tools", href: "/for" },
  solution: { label: "Solutions", href: "/solutions" },
  legal: null,
};

export function contentBreadcrumbs(page: ContentPage): { label: string; href?: string }[] {
  const crumbs: { label: string; href?: string }[] = [{ label: "Home", href: "/" }];
  const hub = HUB_BY_KIND[page.kind];
  if (hub) crumbs.push(hub);
  crumbs.push({ label: page.title });
  return crumbs;
}

/** Every screenshot a post shows, once each. Image search sends more visits than you'd expect for how-to posts. */
export function blogPostImages(post: BlogPost): string[] {
  const images = [
    ...(post.steps?.items.flatMap((step) => (step.image ? [step.image] : [])) ?? []),
    ...(post.conversion?.gap.image ? [post.conversion.gap.image] : []),
    ...post.blocks.flatMap((block) => (block.type === "image" ? [block.image] : [])),
  ];
  return [...new Set(images.map((image) => image.src))];
}

export function buildSitemapEntries(): SitemapEntry[] {
  const home: SitemapEntry = {
    path: "/",
    lastModified: "2026-11-12",
    changeFrequency: "weekly",
    priority: 1,
  };

  const hubs: SitemapEntry[] = [
    { path: RESOURCES_PATH, lastModified: "2026-11-30", changeFrequency: "weekly", priority: 0.8 },
    ...RESOURCE_CATEGORIES.map((category) => ({
      path: resourceCategoryPath(category.slug),
      lastModified: "2026-11-30",
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    { path: "/compare", lastModified: "2026-08-05", changeFrequency: "weekly", priority: 0.8 },
    // /for hub omitted — all /for/* pages are noindex to keep brand signals focused on home + solutions
    { path: "/solutions", lastModified: "2026-08-04", changeFrequency: "weekly", priority: 0.9 },
    { path: "/contact", lastModified: "2026-07-19", changeFrequency: "monthly", priority: 0.5 },
    { path: "/authors/dinuda-yaggahavita", lastModified: "2026-07-22", changeFrequency: "monthly", priority: 0.5 },
  ];

  const pages = ALL_CONTENT_PAGES.filter((page) => page.indexable !== false).map((page) => ({
    path: page.path,
    lastModified: page.updatedAt,
    changeFrequency: (page.kind === "legal" ? "yearly" : "monthly") as SitemapEntry["changeFrequency"],
    priority: 0.8,
  }));

  const blogPages = BLOG_POSTS.map((post) => ({
    path: post.path,
    lastModified: post.updatedAt,
    changeFrequency: "monthly" as const,
    priority: 0.7,
    images: blogPostImages(post),
  }));

  return [home, ...hubs, ...blogPages, ...pages];
}

/** Priority cite URLs for answer engines — keep short so brand entity stays clear. */
export const AEO_CITE_PATHS = [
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
] as const;
