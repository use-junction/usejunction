import { ArrowRight } from "lucide-react";
import { TrackedLink } from "@/components/public/tracked-link";

/** One line and one button, the full width of the column. The only call to action a resource page ends on. */
export function SignupBar({ text, label, href, properties }: { text: string; label: string; href: string; properties: Record<string, string | number> }) {
  return (
    <div className="flex flex-col border border-border bg-white sm:flex-row sm:items-stretch">
      <p className="flex flex-1 items-center px-5 py-4 font-medium text-foreground">{text}</p>
      <TrackedLink
        href={href}
        event="blog_cta_click"
        properties={{ ...properties, label }}
        className="flex items-center justify-between gap-8 bg-brand-yellow px-5 py-4 font-semibold text-foreground transition-colors hover:bg-brand-yellow-hover"
      >
        {label} <ArrowRight className="size-4" />
      </TrackedLink>
    </div>
  );
}
