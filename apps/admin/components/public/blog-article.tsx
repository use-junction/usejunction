import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, Tag } from "lucide-react";
import type { BlogPost } from "@/content/types";
import { getRelatedPages } from "@/content/registry";
import { buildBlogPostJsonLd } from "@/lib/public/json-ld";
import { siteConfig } from "@/lib/public/config";
import { BlogInlineContent } from "@/components/public/blog-inline";
import { BlogSteps } from "@/components/public/blog-steps";
import { BlogConversion } from "@/components/public/blog-conversion";
import { TrackedLink } from "@/components/public/tracked-link";
import { resourceItems } from "@/content/resource-items";
import { RESOURCES_PATH, resourceCategoryOf, resourceCategoryPath } from "@/content/resources";
import { BlogChip, blogChips, formatBlogDate, headingId } from "@/components/public/blog-card";
import { AuthorAvatar } from "@/components/public/author-avatar";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { ResourceCards } from "@/components/public/resource-cards";
import { SignupBar } from "@/components/public/signup-bar";
import { SiteFooter } from "@/components/public/site-footer";

export function BlogArticle({ post }: { post: BlogPost }) {
  const jsonLd = buildBlogPostJsonLd(post);
  const updated = post.updatedAt !== post.publishedAt;
  const category = resourceCategoryOf(post.slug);
  // Three more resources as cards: the post's own related posts first, then the same category, then the rest.
  const others = resourceItems().filter((item) => item.path !== post.path);
  const related = post.relatedPaths.flatMap((path) => others.filter((item) => item.path === path));
  const more = [...new Set([...related, ...others.filter((item) => item.category.slug === category.slug), ...others])].slice(0, 3);
  // Related pages that aren't resources (solutions, comparisons) stay as plain links.
  const relatedPages = getRelatedPages(post).filter((page) => !page.path.startsWith(`${RESOURCES_PATH}/`));
  // "On this page": every section a reader can jump to, in page order.
  const sections = [
    ...(post.steps?.items.map((step) => ({ id: step.id, label: step.title })) ?? []),
    ...(post.steps && post.conversion ? [{ id: "gap-title", label: post.conversion.gap.title }] : []),
    ...(!post.steps && post.takeaways.length ? [{ id: "key-takeaways", label: "Key takeaways" }] : []),
    ...post.blocks.flatMap((block) => (block.type === "heading" ? [{ id: headingId(block.text), label: block.text }] : [])),
    ...(post.faq?.length ? [{ id: "faq", label: post.steps ? "Questions" : "Frequently asked questions" }] : []),
  ];
  const takeaways = post.takeaways.length ? (
    <section aria-labelledby="key-takeaways" className="mt-10">
      <h2 id="key-takeaways" className="scroll-mt-28 font-display text-2xl font-semibold tracking-[-0.02em] text-foreground">Key takeaways</h2>
      <ul className="mt-4 grid list-disc gap-2 pl-5 text-[1.0625rem] leading-7 text-muted-foreground marker:text-primary">
        {post.takeaways.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </section>
  ) : null;

  return (
    <>
      {jsonLd.map((data, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
      ))}
      <main className="bg-background pt-28 lg:pt-32">
        <div className="mx-auto w-full max-w-[800px] px-4 pb-16 sm:px-6 lg:pb-24 xl:max-w-[1100px]">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Resources", href: RESOURCES_PATH }, { label: category.label, href: resourceCategoryPath(category.slug) }, { label: post.title }]} />
        <div className="mt-7 xl:grid xl:grid-cols-[minmax(0,752px)_minmax(0,1fr)] xl:gap-14">
        <article className="min-w-0">
          <h1 className="font-display text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-foreground sm:text-4xl lg:text-[2.75rem]">
            {post.title}
          </h1>

          {post.steps ? (
            <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
              <AuthorAvatar author={post.author} size={28} />
              <span>
              <Link href={post.author.path} rel="author" className="font-medium text-foreground hover:text-primary">{post.author.name}</Link>
              {" · "}{updated ? "Updated" : "Published"} <time dateTime={post.updatedAt}>{formatBlogDate(post.updatedAt)}</time>
              </span>
            </p>
          ) : (
            <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-5 text-sm">
              <div>
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><Tag className="size-3.5" /> Category</dt>
                <dd className="mt-2 flex flex-wrap gap-2">{blogChips(post).map((chip) => <BlogChip key={chip}>{chip}</BlogChip>)}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="size-3.5" /> {updated ? "Updated" : "Published"}</dt>
                <dd className="mt-2 font-medium text-foreground">
                  <time dateTime={post.updatedAt}>{formatBlogDate(post.updatedAt)}</time>
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="size-3.5" /> Read time</dt>
                <dd className="mt-2 font-medium text-foreground">{post.readingMinutes} min</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Written by</dt>
                <dd className="mt-2 font-medium"><Link href={post.author.path} rel="author" className="text-foreground hover:text-primary">{post.author.name}</Link></dd>
              </div>
            </dl>
          )}

          {post.steps ? (
            <>
              <BlogSteps title={post.steps.title} summary={post.steps.summary} items={post.steps.items} />
              {post.conversion ? <BlogConversion conversion={post.conversion} postSlug={post.slug} /> : null}
            </>
          ) : (
            <>
              <figure className="mt-9 overflow-hidden rounded-md border border-border bg-[#f3f2ea]">
                <Image src={post.heroImage.src} alt={post.heroImage.alt} width={post.heroImage.width} height={post.heroImage.height} priority sizes="(max-width: 840px) 100vw, 800px" className="h-auto w-full" />
              </figure>
              <p className="mt-10 text-lg font-semibold leading-8 text-foreground">{post.answer}</p>
              {takeaways}
            </>
          )}

          {post.blocks.map((block, index) => {
            if (block.type === "heading") {
              const id = headingId(block.text);
              return (
                <h2 key={`${block.text}-${index}`} id={id} className="group mt-14 scroll-mt-28 font-display text-2xl font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-[1.75rem]">
                  <a href={`#${id}`} className="hover:text-primary">{block.text}</a>
                </h2>
              );
            }
            if (block.type === "paragraph") {
              return <p key={index} className="mt-5 text-[1.0625rem] leading-8 text-muted-foreground"><BlogInlineContent content={block.content} /></p>;
            }
            if (block.type === "list") {
              return (
                <ul key={index} className="mt-5 grid list-disc gap-2 pl-5 text-[1.0625rem] leading-8 text-muted-foreground marker:text-primary">
                  {block.items.map((item, itemIndex) => <li key={itemIndex}><BlogInlineContent content={item} /></li>)}
                </ul>
              );
            }
            if (block.type === "quote") {
              return <blockquote key={index} className="my-10 border-l-4 border-brand-yellow bg-brand-yellow-pale px-6 py-6 font-display text-xl font-medium leading-8 text-foreground"><BlogInlineContent content={block.content} /></blockquote>;
            }
            if (block.type === "table") {
              return (
                <div key={index} className={`overflow-x-auto ${block.captionHidden ? "mb-10 mt-5" : "my-10"} overscroll-x-contain`} role="region" aria-label={block.caption} tabIndex={0}>
                  <table className={`w-full border-collapse text-left text-[0.9375rem] ${block.columns.length > 3 ? "min-w-[36rem]" : ""}`}>
                    <caption className={block.captionHidden ? "sr-only" : "pb-3 text-left text-sm text-muted-foreground"}>{block.caption}</caption>
                    <thead>
                      <tr className="border-b-2 border-foreground">
                        {block.columns.map((column) => <th key={column} scope="col" className="py-3 pr-4 font-semibold text-foreground">{column}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {block.rows.map((row) => (
                        <tr key={row[0]} className="border-b border-border align-top">
                          {row.map((cell, cellIndex) => cellIndex === 0
                            ? <th key={cellIndex} scope="row" className="py-3 pr-4 font-medium text-foreground">{cell}</th>
                            : <td key={cellIndex} className="py-3 pr-4 text-muted-foreground">{cell}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
            return (
              <figure key={index} className="my-10 overflow-hidden rounded-md border border-border bg-white p-2 sm:p-3">
                <Image src={block.image.src} alt={block.image.alt} width={block.image.width} height={block.image.height} sizes="(max-width: 840px) 92vw, 800px" className="h-auto w-full" />
                {block.image.caption ? <figcaption className="px-2 pb-1 pt-3 text-sm text-muted-foreground">{block.image.caption}</figcaption> : null}
              </figure>
            );
          })}

          {post.faq?.length ? (
            <section aria-labelledby="faq" className="mt-16">
              <h2 id="faq" className="scroll-mt-28 font-display text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-[1.75rem]">{post.steps ? "Questions" : "Frequently asked questions"}</h2>
              {post.steps ? (
                <dl className="mt-5 grid gap-5">
                  {post.faq.map((item) => (
                    <div key={item.question}>
                      <dt className="font-semibold text-foreground">{item.question}</dt>
                      <dd className="mt-1 text-[1.0625rem] leading-7 text-muted-foreground">{item.answer}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="mt-6 divide-y divide-border border-y border-border">
                  {post.faq.map((item) => (
                    <details key={item.question} className="group py-5" open>
                      <summary className="cursor-pointer list-none font-semibold text-foreground">{item.question}</summary>
                      <p className="mt-3 text-[1.0625rem] leading-8 text-muted-foreground">{item.answer}</p>
                    </details>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          <BlogCtaBox post={post} />

          <section className="mt-14 flex gap-4 border-t border-border pt-10">
            <AuthorAvatar author={post.author} size={56} />
            <div>
              <Link href={post.author.path} rel="author" className="font-semibold hover:text-primary">{post.author.name}</Link>
              <p className="text-sm text-muted-foreground">{post.author.role}</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{post.author.bio}</p>
            </div>
          </section>

          {relatedPages.length ? (
            <nav className="mt-12 border-t border-border pt-10" aria-label="Related pages">
              <p className="text-sm font-semibold text-foreground">Related</p>
              <ul className="mt-4 grid gap-2">
                {relatedPages.map((page) => <li key={page.path}><Link href={page.path} className="text-primary hover:underline">{page.title}</Link></li>)}
              </ul>
            </nav>
          ) : null}
        </article>

        {sections.length > 1 ? (
          <aside className="hidden xl:block">
            <nav aria-label="On this page" className="sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto border-l border-border pl-5 text-sm">
              <p className="font-medium text-foreground">On this page</p>
              <ul className="mt-3 grid gap-2.5">
                {sections.map((section) => (
                  <li key={section.id}><a href={`#${section.id}`} className="block leading-5 text-muted-foreground hover:text-foreground">{section.label}</a></li>
                ))}
              </ul>
            </nav>
          </aside>
        ) : null}
        </div>

        {more.length ? (
          <section aria-labelledby="more-resources" className="mt-16 border-t border-border pt-12">
            <h2 id="more-resources" className="mb-6 font-display text-2xl font-semibold tracking-[-0.02em]">More resources</h2>
            <ResourceCards items={more} headingLevel={3} />
          </section>
        ) : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

const DEFAULT_CTA: NonNullable<BlogPost["cta"]> = {
  title: "See your AI coding stack as one system.",
  body: "Usage, cost, plans, and seats for every developer and every tool. Self-host it or use the managed version.",
  primary: { label: "Get started", href: siteConfig.signupUrl },
  secondary: { label: "View on GitHub", href: siteConfig.githubUrl },
};

function BlogCtaBox({ post }: { post: BlogPost }) {
  const cta = post.cta ?? DEFAULT_CTA;
  const tracking = (label: string, placement = "end") => ({ post: post.slug, placement, label });
  const external = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {});
  // One line and one button when that is all there is to say.
  if (!cta.body && !cta.secondary) {
    return (
      <div className="mt-16">
        <SignupBar text={cta.title} label={cta.primary.label} href={cta.primary.href} properties={{ post: post.slug, placement: "end" }} />
      </div>
    );
  }
  return (
    <section className="mt-16 rounded-md border border-primary/25 bg-primary-pale p-6 sm:p-8">
      <h2 className="font-display text-2xl font-semibold tracking-tight">{cta.title}</h2>
      {cta.body ? <p className="mt-3 leading-7 text-muted-foreground">{cta.body}</p> : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <TrackedLink href={cta.primary.href} event="blog_cta_click" properties={tracking(cta.primary.label)} className="public-btn public-btn-yellow rounded-none font-semibold" {...external(cta.primary.href)}>
          {cta.primary.label} <ArrowRight className="size-4" />
        </TrackedLink>
        {cta.secondary ? (
          <TrackedLink href={cta.secondary.href} event="blog_cta_click" properties={tracking(cta.secondary.label)} className="public-btn public-btn-outline rounded-none font-semibold" {...external(cta.secondary.href)}>
            {cta.secondary.label}
          </TrackedLink>
        ) : null}
      </div>
    </section>
  );
}
