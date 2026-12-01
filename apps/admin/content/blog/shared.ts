import type { BlogConversion, BlogImage, BlogInline } from "@/content/types";
import { siteConfig } from "@/lib/public/config";
import { USER_LIMIT_FREE } from "@/lib/saas-billing/entitlements";

/**
 * Every resource is built like "How to check your team's usage in Claude Admin":
 * short numbered steps with real screenshots, then the one thing the vendor's own admin can't show
 * (with the UseJunction screen that shows it), one sign-up button, a line for someone on their own,
 * one or two decision tables, and three short questions.
 *
 * Screenshots are plain crops made by scripts/frame-screenshots.mjs. The UseJunction screens show one
 * fictional example team, Northwind Labs (scripts/seed-demo-northwind.ts).
 */

export const text = (value: string, strong = false): BlogInline => ({ text: value, strong });

/** The sign-up line under every post's gap. */
export function signUp(label: string): BlogConversion["team"] {
  return {
    link: { label, href: siteConfig.signupUrl },
    note: `Free for your first ${USER_LIMIT_FREE} seats. Each person installs a small agent that reads usage numbers only, never prompts or code.`,
    source: { label: "The code is on GitHub.", href: siteConfig.githubUrl },
  };
}

/** For a reader on their own: their own usage in the terminal, no account. */
export const SOLO_COMMAND: NonNullable<BlogConversion["command"]> = { lead: "Just you?", value: "npx usejunction@latest", note: "No account." };

/** A post's images live in public/blog/<slug>/. Width and height are the size shown; the files are twice that. */
export const shot = (slug: string, name: string, alt: string, width: number, height: number): BlogImage => ({
  src: `/blog/${slug}/${name}.webp`,
  alt,
  width,
  height,
});

/** The 1200x630 Open Graph image, made by scripts/render-blog-covers.mjs. */
export const socialImage = (slug: string, alt: string): BlogImage => ({ src: `/blog/${slug}/social.png`, alt, width: 1200, height: 630 });

/** The card on /resources: a 16:10 crop of one of the post's own screenshots. */
export const cardImage = (slug: string, alt: string): BlogImage => ({ src: `/blog/${slug}/card.webp`, alt, width: 720, height: 450 });
