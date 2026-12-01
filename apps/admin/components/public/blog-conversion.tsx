import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { BlogConversion as Conversion } from "@/content/types";
import { BlogInlineContent } from "@/components/public/blog-inline";
import { CopyCommand } from "@/components/public/copy-command";
import { EmailInstallLink } from "@/components/public/email-install-link";
import { TrackedLink } from "@/components/public/tracked-link";

/** Where the steps run out, what the product shows instead, and one button. */
export function BlogConversion({ conversion, postSlug }: { conversion: Conversion; postSlug: string }) {
  const { gap, team, command } = conversion;
  return (
    <section aria-labelledby="gap-title" className="mt-14">
      <h2 id="gap-title" className="scroll-mt-28 font-display text-2xl font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-[1.75rem]">{gap.title}</h2>
      <p className="mt-3 text-[1.0625rem] leading-7 text-muted-foreground"><BlogInlineContent content={gap.body} /></p>
      {gap.image ? (
        <Image src={gap.image.src} alt={gap.image.alt} width={gap.image.width} height={gap.image.height} sizes="(max-width: 840px) 92vw, 752px" className="mt-6 h-auto w-full rounded-sm border border-border" />
      ) : null}

      <TrackedLink href={team.link.href} event="blog_cta_click" properties={{ post: postSlug, placement: "gap", label: team.link.label }} className="public-btn public-btn-yellow mt-6 rounded-none font-semibold">
        {team.link.label} <ArrowRight className="size-4" />
      </TrackedLink>
      <p className="mt-3 text-[0.9375rem] leading-6 text-muted-foreground">
        {team.note}
        {team.source ? (
          <>
            {" "}
            <TrackedLink href={team.source.href} event="blog_cta_click" properties={{ post: postSlug, placement: "gap", label: team.source.label }} target="_blank" rel="noopener noreferrer" className="text-foreground underline decoration-border underline-offset-4">
              {team.source.label}
            </TrackedLink>
          </>
        ) : null}
      </p>
      {conversion.emailInstallLink ? <EmailInstallLink postSlug={postSlug} /> : null}

      {command ? (
        <p className="mt-4 text-[0.9375rem] leading-7 text-muted-foreground">
          {command.lead}{" "}
          <CopyCommand value={command.value} event="blog_command_copy" properties={{ post: postSlug, command: command.value }} />{" "}
          {command.note}
        </p>
      ) : null}
    </section>
  );
}
