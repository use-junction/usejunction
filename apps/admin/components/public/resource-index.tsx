import Link from "next/link";
import { resourceCategoryCounts, resourceItems } from "@/content/resource-items";
import { RESOURCES_PATH, resourceCategoryPath, type ResourceCategory } from "@/content/resources";
import { buildHubJsonLd } from "@/lib/public/json-ld";
import { siteConfig } from "@/lib/public/config";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { ResourceGrid } from "@/components/public/resource-grid";
import { SignupBar } from "@/components/public/signup-bar";
import { SiteFooter } from "@/components/public/site-footer";

export const RESOURCES_TITLE = "Resources";
export const RESOURCES_DESCRIPTION = "Step-by-step guides to AI coding usage, limits, seats and spend for engineering teams.";

/**
 * /resources and /resources/<category>: a row of category filters, a search box, and a card per post
 * with one of the post's own screenshots. Newest first.
 */
export function ResourceIndex({ category }: { category?: ResourceCategory }) {
  const items = resourceItems(category?.slug);
  const counts = resourceCategoryCounts();
  const total = counts.reduce((sum, { count }) => sum + count, 0);
  const path = category ? resourceCategoryPath(category.slug) : RESOURCES_PATH;
  const title = category ? `${category.label} resources` : RESOURCES_TITLE;
  const description = category ? category.description : RESOURCES_DESCRIPTION;
  const jsonLd = buildHubJsonLd({ name: `${title} · UseJunction`, description, path, items: items.map((item) => ({ name: item.title, path: item.path })) });
  const filters = [{ label: "All", href: RESOURCES_PATH, count: total, active: !category }, ...counts.map(({ category: option, count }) => ({ label: option.label, href: resourceCategoryPath(option.slug), count, active: option.slug === category?.slug }))];

  return (
    <>
      {jsonLd.map((data, index) => <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />)}
      <main className="min-h-[70vh] bg-background pb-16 pt-28 lg:pb-24 lg:pt-32">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, ...(category ? [{ label: RESOURCES_TITLE, href: RESOURCES_PATH }, { label: category.label }] : [{ label: RESOURCES_TITLE }])]} />
          <h1 className="mt-6 font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">{description}</p>

          <nav aria-label="Filter by topic" className="mt-8">
            <ul className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <li key={filter.href}>
                  <Link
                    href={filter.href}
                    aria-current={filter.active ? "page" : undefined}
                    className={`inline-flex items-center gap-2 rounded-sm border px-3 py-1.5 text-sm font-medium transition-colors ${
                      filter.active ? "border-foreground bg-foreground" : "border-border bg-white hover:border-foreground/40"
                    }`}
                  >
                    <span className={filter.active ? "text-background" : "text-foreground"}>{filter.label}</span>
                    <span className={filter.active ? "text-background/60" : "text-muted-foreground"}>{filter.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <ResourceGrid items={items} />

          <div className="mt-16">
            <SignupBar
              text="See your team’s AI coding usage, limits and spend in one place."
              label="Start free"
              href={siteConfig.signupUrl}
              properties={{ post: category ? `resources-${category.slug}` : "resources", placement: "index" }}
            />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
