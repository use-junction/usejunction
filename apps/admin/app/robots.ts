import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/public/site-url";

/**
 * The crawlers answer engines use to search, fetch and train. They get the same rules as everyone, by name, so
 * nobody has to guess whether "*" was meant to include them. A named group replaces "*" for that crawler, which is
 * why the private paths are repeated.
 */
export const ANSWER_ENGINE_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "Meta-ExternalAgent",
  "MistralAI-User",
  "DuckAssistBot",
  "CCBot",
] as const;

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  const rule = {
    allow: ["/", "/resources", "/compare", "/for", "/solutions", "/authors", "/privacy", "/terms", "/contact", "/llms.txt", "/llms-full.txt"],
    disallow: [
      "/dashboard",
      "/team",
      "/tools",
      "/activity",
      "/signals",
      "/settings",
      "/api/",
      "/onboarding",
      "/join",
      "/i/",
      "/me",
      "/login",
      "/signup",
      "/forgot-password",
      "/reset-password",
      "/verify",
    ],
  };
  return {
    rules: [
      { userAgent: "*", ...rule },
      { userAgent: [...ANSWER_ENGINE_CRAWLERS], ...rule },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
