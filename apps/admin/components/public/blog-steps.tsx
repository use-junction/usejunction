import Image from "next/image";
import type { BlogStep } from "@/content/types";
import { BlogInlineContent } from "@/components/public/blog-inline";

/**
 * How-to steps, all visible, one after the other: what to click, then the screenshot under it.
 * Screenshots are shown at their own size (never stretched), so a small menu stays small.
 * Each step has an id so it can be linked to.
 */
export function BlogSteps({ title, summary, items }: { title: string; summary?: string; items: BlogStep[] }) {
  return (
    <section aria-labelledby="steps-title" className="mt-7">
      <h2 id="steps-title" className="sr-only">{title}</h2>
      {summary ? <p className="text-xl font-semibold leading-8 text-foreground">{summary}</p> : null}
      <ol className={`grid gap-10 border-t border-border pt-8 ${summary ? "mt-7" : ""}`}>
        {items.map((step, index) => (
          <li key={step.id} id={step.id} className="scroll-mt-28">
            <div className="flex gap-3">
              <span aria-hidden className="w-5 shrink-0 font-mono text-sm leading-7 text-muted-foreground">{index + 1}</span>
              <h3 className="text-lg font-semibold leading-7 text-foreground">{step.title}</h3>
            </div>
            <p className="mt-1.5 text-[1.0625rem] leading-7 text-muted-foreground sm:pl-8"><BlogInlineContent content={step.body} /></p>
            {step.image ? (
              <Image
                src={step.image.src}
                alt={step.image.alt}
                width={step.image.width}
                height={step.image.height}
                sizes={`(max-width: 840px) 92vw, ${step.image.width}px`}
                className="mt-4 h-auto max-w-full rounded-sm border border-border sm:ml-8 sm:max-w-[calc(100%-2rem)]"
                {...(index === 0 ? { priority: true } : {})}
              />
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
