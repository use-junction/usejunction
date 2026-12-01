import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogArticle } from "@/components/public/blog-article";
import { findResource, resourceParams } from "@/content/resource-items";
import { blogPostMetadata } from "@/lib/public/seo-metadata";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return resourceParams("guides");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = findResource("guides", (await params).slug);
  return post ? blogPostMetadata(post) : {};
}

/** Posts keep the URL they were published at; /resources is only the index (content/resources.ts). */
export default async function ResourcePage({ params }: Props) {
  const post = findResource("guides", (await params).slug);
  if (!post) notFound();
  return <BlogArticle post={post} />;
}
