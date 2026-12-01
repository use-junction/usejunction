"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import type { ResourceItem } from "@/content/resource-items";
import { ResourceCards } from "@/components/public/resource-cards";

/** What the search box matches against: title, description and category. */
const haystack = (item: ResourceItem) => `${item.title} ${item.description} ${item.category.label}`.toLowerCase();

/** Every resource as a card with one of its own screenshots, and a box that narrows the cards as you type. */
export function ResourceGrid({ items, headingLevel = 2 }: { items: ResourceItem[]; headingLevel?: 2 | 3 }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = words.length ? items.filter((item) => words.every((word) => haystack(item).includes(word))) : items;

  return (
    <>
      <label className="relative mt-6 block sm:max-w-sm">
        <span className="sr-only">Search resources</span>
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search, e.g. Cursor seats"
          className="h-10 w-full rounded-sm border border-border bg-white pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
      </label>
      <p className="sr-only" aria-live="polite">{words.length ? `${shown.length} of ${items.length} resources` : ""}</p>

      {shown.length ? (
        <div className="mt-8"><ResourceCards items={shown} headingLevel={headingLevel} /></div>
      ) : (
        <p className="mt-8 border-y border-border py-10 text-muted-foreground">
          Nothing matches “{query}”.{" "}
          <button type="button" onClick={() => setQuery("")} className="font-medium text-primary hover:underline">Clear search</button>
        </p>
      )}
    </>
  );
}
