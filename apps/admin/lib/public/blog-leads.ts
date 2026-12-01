import { siteConfig } from "@/lib/public/config";
import { USER_LIMIT_FREE } from "@/lib/saas-billing/entitlements";

/** For the install link email a reader can ask for from a post. */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function readEmail(value: unknown): string | null {
  const email = String(value ?? "").trim().toLowerCase();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

export function readPostSlug(value: unknown): string {
  return String(value ?? "").replace(/[^a-z0-9-]/g, "").slice(0, 80) || "unknown";
}

export function installLinkEmail(): { subject: string; text: string } {
  const base = siteConfig.url.replace(/\/$/, "");
  return {
    subject: "Set up UseJunction when you’re back at your computer",
    text: [
      "Hi,",
      "",
      "You asked for this on usejunction.dev. Two ways to start:",
      "",
      "1. See your own Claude Code, Codex and Cursor usage. Runs on your machine, no account:",
      "   npx usejunction@latest",
      "",
      `2. Set it up for your team (free for your first ${USER_LIMIT_FREE} seats):`,
      `   ${base}${siteConfig.signupUrl}`,
      "",
      "If you didn’t ask for this, ignore it. You won’t hear from us again.",
      "",
      "Dinuda, UseJunction",
    ].join("\n"),
  };
}
