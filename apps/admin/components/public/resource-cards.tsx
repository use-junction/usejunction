import Image from "next/image";
import Link from "next/link";
import type { ResourceItem } from "@/content/resource-items";
import { formatBlogDate } from "@/components/public/blog-card";

/** Resources as cards, each with one of the post's own screenshots. */
export function ResourceCards({ items, headingLevel = 2, columns = 3 }: { items: ResourceItem[]; headingLevel?: 2 | 3; columns?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className={`grid gap-x-6 gap-y-10 sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : ""}`}>
      {items.map((item) => (
        <li key={item.path} className="group relative flex flex-col">
          <div className="aspect-[16/10] overflow-hidden rounded-sm border border-border bg-[#f3f2ea]">
            <Image
              src={item.image.src}
              alt=""
              width={item.image.width}
              height={item.image.height}
              sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 360px"
              className="h-full w-full object-cover object-left-top transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </div>
          <p className="mt-4 text-xs font-medium uppercase tracking-[0.08em] text-primary-dark">{item.category.label}</p>
          <Heading className="mt-1.5 text-lg font-semibold leading-snug text-foreground">
            <Link href={item.path} className="after:absolute after:inset-0 group-hover:text-primary">{item.title}</Link>
          </Heading>
          <p className="mt-1.5 line-clamp-3 leading-7 text-muted-foreground">{item.description}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            <time dateTime={item.publishedAt}>{formatBlogDate(item.publishedAt)}</time>
          </p>
        </li>
      ))}
    </ul>
  );
}
