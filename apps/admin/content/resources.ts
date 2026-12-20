/**
 * /resources is the index for every post, grouped by category (/resources/<category>).
 * Each post keeps the address it was first published and indexed at, /blog/<slug> or /guides/<slug>,
 * so moving things around on the index never changes a URL that search engines already rank.
 *
 * This file has no imports on purpose: next.config.ts reads it to build the permanent redirects
 * for the old /blog and /guides index pages, and next.config can't resolve "@/".
 */

export const RESOURCES_PATH = "/resources";

export const RESOURCE_CATEGORIES = [
  {
    slug: "claude",
    label: "Claude",
    description: "Claude Team seats, usage limits, admin analytics and what each person needs.",
  },
  {
    slug: "usage",
    label: "Usage and limits",
    description: "Who uses which AI coding tool, how much of each plan they use, and who is close to a limit.",
  },
  {
    slug: "spend",
    label: "AI spend",
    description: "What AI coding tools cost per person and per tool, and where the money goes.",
  },
  {
    slug: "observability",
    label: "Observability",
    description: "What AI coding observability is, and how it differs from other engineering tools.",
  },
] as const;

export type ResourceCategorySlug = (typeof RESOURCE_CATEGORIES)[number]["slug"];
export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

/** Every post, with its category and the section its URL lives in. Never change `section` for a published post. */
export const RESOURCE_ENTRIES: { slug: string; category: ResourceCategorySlug; section: "blog" | "guides" }[] = [
  { slug: "check-claude-team-usage", category: "claude", section: "blog" },
  { slug: "claude-for-startups-team-seats", category: "claude", section: "blog" },
  { slug: "claude-premium-vs-standard-seat", category: "claude", section: "guides" },
  { slug: "change-claude-team-seat", category: "claude", section: "blog" },
  { slug: "claude-for-startups-seat-setup", category: "claude", section: "blog" },
  { slug: "claude-team-usage-limits", category: "claude", section: "guides" },
  { slug: "claude-enterprise-analytics-api", category: "claude", section: "guides" },
  { slug: "claude-usage-tracker", category: "claude", section: "guides" },
  { slug: "claude-usage-credits", category: "claude", section: "guides" },
  { slug: "when-does-claude-usage-reset", category: "claude", section: "guides" },
  { slug: "claude-code-cost-usage-team", category: "spend", section: "guides" },
  { slug: "codexbar-for-teams", category: "usage", section: "blog" },
  { slug: "check-codex-usage-limits", category: "usage", section: "guides" },
  { slug: "see-plan-usage-and-waste", category: "usage", section: "guides" },
  { slug: "see-team-ai-coding-usage", category: "usage", section: "guides" },
  { slug: "see-my-teams-ai-spend", category: "spend", section: "blog" },
  { slug: "codeburn-alternative-for-teams", category: "spend", section: "blog" },
  { slug: "ai-coding-observability-vs-jellyfish-dx-linearb", category: "spend", section: "blog" },
  { slug: "personal-vs-company-api-keys", category: "spend", section: "guides" },
  { slug: "what-is-ai-coding-observability", category: "observability", section: "blog" },
  { slug: "open-source-wakatime-alternative-for-ai-coding", category: "observability", section: "guides" },
  { slug: "grok-build-usage-limits", category: "usage", section: "guides" },
  { slug: "copilot-ai-credits", category: "spend", section: "guides" },
  { slug: "what-is-tokenmaxxing", category: "observability", section: "blog" },
  { slug: "grok-build-vs-claude-code-vs-codex-pricing", category: "spend", section: "blog" },
  { slug: "codexbar-for-windows", category: "usage", section: "blog" },
  { slug: "litellm-alternative-claude-code-spend", category: "spend", section: "blog" },
];

export function resourceCategory(slug: string): ResourceCategory | undefined {
  return RESOURCE_CATEGORIES.find((category) => category.slug === slug);
}

export function resourceCategoryPath(category: ResourceCategorySlug): string {
  return `${RESOURCES_PATH}/${category}`;
}

/** The category a post or guide is filed under. Throws so a new page can't ship without one. */
export function resourceCategoryOf(slug: string): ResourceCategory {
  const entry = RESOURCE_ENTRIES.find((item) => item.slug === slug);
  if (!entry) throw new Error(`"${slug}" has no resource category. Add it to RESOURCE_ENTRIES in content/resources.ts.`);
  return resourceCategory(entry.category)!;
}

export function resourcePath(slug: string): string {
  resourceCategoryOf(slug);
  const entry = RESOURCE_ENTRIES.find((item) => item.slug === slug)!;
  return `/${entry.section}/${slug}`;
}

type Redirect = { source: string; destination: string; permanent: true };

/** The old /blog and /guides index pages point to /resources. Posts keep their own URLs, so they need no redirect. */
export function resourceRedirects(): Redirect[] {
  return [
    { source: "/blog", destination: RESOURCES_PATH, permanent: true },
    { source: "/guides", destination: RESOURCES_PATH, permanent: true },
    { source: "/blog/rss.xml", destination: `${RESOURCES_PATH}/rss.xml`, permanent: true },
    // Posts that were renamed or merged before (already live).
    { source: "/blog/visibility-before-control", destination: resourcePath("what-is-ai-coding-observability"), permanent: true },
    { source: "/blog/stop-wasting-ai-coding-seats", destination: resourcePath("see-plan-usage-and-waste"), permanent: true },
  ];
}
