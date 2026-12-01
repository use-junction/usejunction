import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceIndex } from "@/components/public/resource-index";
import { RESOURCE_CATEGORIES, resourceCategory, resourceCategoryPath } from "@/content/resources";
import { hubMetadata } from "@/lib/public/seo-metadata";

type Props = { params: Promise<{ category: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return RESOURCE_CATEGORIES.map((category) => ({ category: category.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = resourceCategory((await params).category);
  if (!category) return {};
  return hubMetadata({
    title: `${category.label} resources`,
    description: category.description,
    path: resourceCategoryPath(category.slug),
  });
}

export default async function ResourceCategoryPage({ params }: Props) {
  const category = resourceCategory((await params).category);
  if (!category) notFound();
  return <ResourceIndex category={category} />;
}
