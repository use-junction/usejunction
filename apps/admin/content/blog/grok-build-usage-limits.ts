import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "grok-build-usage-limits";

// Checked 2026-12-19 against Grok's own pages, read logged out:
//   Cursor is now Grok Build (30 Nov 2026)   grok.com/news/cursor-is-now-grok-build
//   Usage limits                             docs.grok.com/build/agents-window/help/models-and-usage/usage-limits
//   Modes and commands (/usage)              docs.grok.com/build/modes-and-commands
//   Plans and prices                         grok.com/pricing, docs.grok.com/x-subscription/pricing
// "Settings > Plan & Usage" is the name in the Desktop 3.35 changelog (16 Dec 2026). The docs disagree on whether
// per-member spend limits need Enterprise, so the FAQ only repeats the Teams page. Not checked in a signed-in account:
// the steps have no screenshots until someone with a Grok Build seat captures them.
// UseJunction still files Grok Build under its old name, Cursor (agent/internal/providers/cursor.go).
// Search queries (Google autocomplete, 2026-12-19): "grok build usage", "grok build usage limits", "grok build usage
// dashboard", "grok build usage check", "grok build usage reset". Sizes are in reports/blog-opportunities-competitor-search-2026-12-19.md.
const images = {
  limits: shot(
    slug,
    "limits",
    "UseJunction’s Cursor page for Northwind Labs, an example team: each person’s plan and how much of it is used. Jonas Weber is at 84%, and Priya Natarajan is on a personal Hobby plan with a Gmail address",
    752,
    323,
  ),
};

export const GROK_BUILD_USAGE_LIMITS_POST: BlogPost = {
  slug,
  path: "/guides/grok-build-usage-limits",
  title: "How to Check Grok Build Usage and Limits (Formerly Cursor)",
  seoTitle: "Grok Build Usage: Check Your Limits and Your Team’s",
  description:
    "Where to check Grok Build usage and limits after the Cursor rename: the web dashboard, the app, the /usage command, and how an admin sees each member.",
  answer:
    "To check your Grok Build usage, open grok.com/dashboard/usage. It shows how much of your weekly pool you have used, the next reset date and your prepaid credit. The desktop app shows the same under Settings → Plan & Usage, and the terminal has a /usage command. Grok Build is the new name for Cursor, since 30 November 2026. Older Cursor plans reset monthly and show Included Usage and On-Demand Usage at grok.com/dashboard/billing. Team and Enterprise admins see each member’s usage at grok.com/dashboard/insights. That dashboard covers Grok Build only, not Claude Code, Codex or Copilot.",
  takeaways: [
    "Your usage is at grok.com/dashboard/usage, in Settings → Plan & Usage in the app, and under /usage in the terminal.",
    "New plans refresh weekly and unused usage does not roll over. Older Cursor plans reset monthly.",
    "Admins on Teams or Enterprise see each member at grok.com/dashboard/insights, for Grok Build only.",
  ],
  primaryKeyword: "grok build usage",
  secondaryKeywords: [
    "grok build usage limits",
    "grok build usage dashboard",
    "grok build usage check",
    "grok build usage reset",
    "grok build limits",
    "cursor usage",
    "grok build team usage",
  ],
  topics: ["Grok Build", "Cursor", "Usage limits"],
  software: [{ name: "Grok Build", url: "https://grok.com/product/build", sameAs: ["https://cursor.com"] }],
  sources: [
    { name: "Grok: Cursor is now Grok Build", url: "https://grok.com/news/cursor-is-now-grok-build" },
    { name: "Grok Build docs: Usage limits", url: "https://docs.grok.com/build/agents-window/help/models-and-usage/usage-limits" },
    { name: "Grok Build docs: Modes and commands", url: "https://docs.grok.com/build/modes-and-commands" },
    { name: "Grok pricing", url: "https://grok.com/pricing" },
  ],
  publishedAt: "2026-12-19",
  updatedAt: "2026-12-19",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.limits,
  socialImage: socialImage(slug, "How to check Grok Build usage and limits"),
  card: cardImage(slug, "Each person’s Grok Build plan and how much of it is used"),
  relatedPaths: ["/blog/grok-build-vs-claude-code-vs-codex-pricing", "/guides/see-plan-usage-and-waste", "/guides/personal-vs-company-api-keys", "/blog/codexbar-for-teams"],
  steps: {
    title: "How do I check my Grok Build usage?",
    items: [
      {
        id: "open-usage",
        title: "Open Usage",
        body: [text("Go to "), text("grok.com/dashboard/usage", true), text(". It shows how much of your weekly pool you’ve used, the next reset date and your prepaid credit.")],
      },
      {
        id: "in-the-app",
        title: "Or look in the app",
        body: [text("Settings", true), text(" → "), text("Plan & Usage", true), text(" shows the same remaining usage. In the terminal, type "), text("/usage", true), text(".")],
      },
      {
        id: "old-cursor-plan",
        title: "Still on an old Cursor plan?",
        body: [
          text("Pro, Pro+ and the old Teams plans reset monthly. Open "),
          text("Billing", true),
          text(" at grok.com/dashboard/billing for "),
          text("Included Usage", true),
          text(" and "),
          text("On-Demand Usage", true),
          text("."),
        ],
      },
      {
        id: "team-usage",
        title: "See your team’s usage",
        body: [
          text("Admins on Teams or Enterprise open "),
          text("grok.com/dashboard/insights", true),
          text(" for each member’s usage. The "),
          text("Members", true),
          text(" tab lists email, role and spend this month."),
        ],
      },
    ],
  },
  conversion: {
    gap: {
      title: "Grok Build only shows Grok Build seats.",
      body: [
        text(
          "It can’t show the Claude Code or Codex seats beside them, or anyone coding on a personal plan. Same idea in UseJunction, which still calls it Cursor: Jonas is at 84% of his plan, and Priya is on a personal Hobby account.",
        ),
      ],
      image: images.limits,
    },
    team: signUp("See everyone’s limits"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Everyone’s limits, across every tool.",
    primary: { label: "See everyone’s limits", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "What each Grok Build plan includes" },
    {
      type: "table",
      caption: "Grok Build plans, monthly price and included usage, December 2026",
      captionHidden: true,
      columns: ["Plan", "A month", "Included usage"],
      rows: [
        ["Free", "$0", "Limited"],
        ["Plus", "$8", "The base pool"],
        ["Premium", "$30", "4x Plus"],
        ["Super", "$100", "15x Plus"],
        ["Ultra", "$200", "50x Plus"],
        ["Teams", "$30, $100 or $200 a seat", "The same pools, per person. Monthly billing only"],
      ],
    },
    { type: "heading", text: "When Grok Build usage resets" },
    {
      type: "table",
      caption: "When Grok Build usage resets, by plan",
      captionHidden: true,
      columns: ["You have", "It resets"],
      rows: [
        ["A new plan (Plus to Ultra, Teams)", "Weekly. Unused usage does not roll over"],
        ["An old Cursor plan (Pro, Pro+, Ultra, old Teams)", "Monthly, with your billing cycle"],
        ["Prepaid credit", "Never. It expires 365 days after you buy it"],
      ],
    },
  ],
  faq: [
    {
      question: "Is Grok Build the same as Cursor?",
      answer: "Yes. Cursor was renamed Grok Build on 30 November 2026. The desktop app, dashboard and docs moved to grok.com, and older Cursor plans carry on as legacy plans.",
    },
    {
      question: "Where is the Grok Build usage dashboard?",
      answer: "The Grok Build usage dashboard is at grok.com/dashboard/usage. It shows how much of your weekly pool is used, the next reset date and your prepaid credit. Admins have a second one at grok.com/dashboard/insights.",
    },
    {
      question: "When does Grok Build usage reset?",
      answer: "Grok Build usage resets every week on the new plans, and unused usage does not roll over. Older Cursor plans reset monthly with the billing cycle.",
    },
    {
      question: "What happens when I run out of Grok Build usage?",
      answer: "When Grok Build usage runs out, you get a notice in the editor. You can buy prepaid credit, wait for the reset or upgrade. Grok’s docs say requests are never downgraded in quality or speed.",
    },
    {
      question: "Do Claude and GPT models count against my Grok Build plan?",
      answer: "No. The weekly Grok Build pool covers Grok’s own models. Claude, GPT and other companies’ models are billed from prepaid credit.",
    },
    {
      question: "Can a Grok Build admin set a limit per person?",
      answer: "On Grok Build Teams, the docs describe one monthly limit for extra usage across the team, a default per member, and per-member overrides on the Members page.",
    },
  ],
};
