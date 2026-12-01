import type { ReactNode } from "react";
import { resourceCategoryOf } from "@/content/resources";
import type { BlogPost } from "@/content/types";

export const formatBlogDate = (value: string) =>
  new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${value}T00:00:00Z`),
  );

/** Stable anchor id for an article heading, so answer engines and readers can deep-link sections. */
export const headingId = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’'"“”]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Category first, then up to two distinct topics. */
export const blogChips = (post: Pick<BlogPost, "slug" | "topics">) => {
  const category = resourceCategoryOf(post.slug).label;
  return [category, ...post.topics.filter((topic) => topic !== category)].slice(0, 3);
};

export function BlogChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-sm border border-primary/40 bg-white px-2 py-0.5 text-xs font-medium text-primary-dark">
      {children}
    </span>
  );
}
