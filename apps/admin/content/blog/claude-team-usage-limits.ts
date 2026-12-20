import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "claude-team-usage-limits";

const images = {
  overview: shot(
    "check-claude-team-usage",
    "analytics-overview",
    "Claude Analytics overview on a Team plan: 3 weekly active members out of 4 seats, an active members chart, and a Members table with chats per person, with no limit usage anywhere",
    752,
    526,
  ),
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction's Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const CLAUDE_TEAM_USAGE_LIMITS_POST: BlogPost = {
  slug,
  path: "/guides/claude-team-usage-limits",
  title: "Claude Team Usage Limits, Explained: Session, Weekly, and How to See Everyone’s",
  seoTitle: "Claude Team Usage Limits: 5-Hour, Weekly, Pooled or Per User",
  description:
    "Claude Team limits are per member, not pooled: a 5-hour session limit and a weekly one. Where each person checks theirs, and how an admin sees everyone’s.",
  answer:
    "Every Claude Team member has two kinds of limit: a session limit that resets every few hours, and a weekly limit that resets at a fixed time each week. Limits are per person, not pooled. Each person checks theirs in Settings → Usage on claude.ai, or with /usage in Claude Code. At the limit they wait for the reset, or keep going on extra usage if the organization turned it on. The Team admin doesn’t show how close each member is to either limit.",
  takeaways: [
    "Two limits per person: a session limit that resets every few hours, and a weekly one. Premium seats have a second weekly limit for Sonnet.",
    "Each person checks theirs in Settings → Usage, or with /usage in Claude Code.",
    "The Team admin shows activity and spend, not how close anyone is to a limit, and Team has no API for it.",
  ],
  primaryKeyword: "claude team usage limits",
  secondaryKeywords: [
    "claude pooled usage",
    "claude team pooled usage",
    "claude team plan usage limit",
    "claude team standard usage limits",
    "claude your usage limits team",
    "claude code usage limits team plan",
    "claude team vs pro usage limits",
    "claude team plan extra usage",
  ],
  topics: ["Claude", "Claude Team", "Usage limits"],
  publishedAt: "2026-10-20",
  updatedAt: "2026-12-01",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.limits,
  socialImage: socialImage(slug, "Claude Team usage limits: session, weekly, and how to see everyone's"),
  card: cardImage(slug, "Weekly and 5-hour limit use for each person on a Claude Team"),
  relatedPaths: [
    "/guides/claude-premium-vs-standard-seat",
    "/blog/check-claude-team-usage",
    "/guides/claude-enterprise-analytics-api",
    "/guides/when-does-claude-usage-reset",
    "/guides/claude-usage-credits",
  ],
  steps: {
    title: "How to check a Claude Team limit",
    items: [
      {
        id: "your-own",
        title: "Check your own",
        body: [text("Settings", true), text(" → "), text("Usage", true), text(" on claude.ai. The current session and week, and when each resets.")],
      },
      {
        id: "in-claude-code",
        title: "Or from the terminal",
        body: [text("Run "), text("/usage", true), text(" in Claude Code. Same limits.")],
      },
      {
        id: "at-the-limit",
        title: "At the limit",
        body: [text("Wait for the reset. Or, with "), text("extra usage", true), text(" on for the organization, keep going and the team is billed.")],
      },
      {
        id: "as-an-admin",
        title: "As an admin",
        body: [text("Analytics", true), text(" shows who’s active and what they spend. Not how close anyone is to a limit.")],
        image: images.overview,
      },
    ],
  },
  conversion: {
    gap: {
      title: "There’s no team view of limits.",
      body: [text("Not in the admin, and Team has no API for it. UseJunction reads the numbers each person sees in Settings → Usage and puts the whole team in one table.")],
      image: images.limits,
    },
    team: signUp("See my team’s limits"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See everyone’s limits in one table.",
    primary: { label: "See my team’s limits", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "The two limits" },
    {
      type: "table",
      caption: "Claude Team session and weekly limits",
      captionHidden: true,
      columns: ["Limit", "Resets", "When you hit it"],
      rows: [
        ["Session", "Every few hours", "Wait, or keep going on extra usage"],
        ["Weekly", "At a fixed time each week", "Wait, extra usage, or a Premium seat"],
        ["Weekly, Sonnet only", "Premium seats only, weekly", "Switch model, or wait"],
      ],
    },
    { type: "heading", text: "How much each seat gets" },
    {
      type: "table",
      caption: "Usage per session on each Claude seat, compared to Pro",
      captionHidden: true,
      columns: ["Seat", "Per session"],
      rows: [
        ["Pro (individual)", "1×"],
        ["Team Standard", "About 1.25× Pro"],
        ["Team Premium", "About 6.25× Pro"],
      ],
    },
    { type: "heading", text: "Is Claude Team usage pooled?" },
    {
      type: "table",
      caption: "What is pooled across a Claude Team plan and what is per person",
      captionHidden: true,
      columns: ["", "Pooled across the team?"],
      rows: [
        ["5-hour session limit", "No. Per member."],
        ["Weekly limit", "No. Per member, and it can’t be transferred."],
        ["Extra usage", "Paid by the organization, used per person"],
        ["Monthly API credits", "Yes. $20 per Standard seat and $100 per Premium, one balance up to $500"],
      ],
    },
    {
      type: "paragraph",
      content: [
        text("The API credits are for the Claude API and Agent SDK, not for chat or interactive Claude Code, and they don’t raise anyone’s limits. An Owner claims them under "),
        text("Organization settings → Billing → API credits → Link organization", true),
        text(". Unused credits expire at the end of each billing cycle."),
      ],
    },
  ],
  faq: [
    {
      question: "Why did I hit my Claude Team limit so fast?",
      answer: "Long Claude Code sessions, large files and the bigger models use the allowance much faster than chat. Settings → Usage shows which limit you hit.",
    },
    {
      question: "Is Claude Team usage pooled across the team?",
      answer:
        "No. Usage limits are per member and can’t be shared or transferred. The only pooled part of a Team plan is the monthly API credit: $20 per Standard seat and $100 per Premium seat, in one balance capped at $500.",
    },
    {
      question: "Are Claude Team limits shared across the team?",
      answer: "No. Each person has their own. One person running out doesn’t affect anyone else.",
    },
    {
      question: "Can an admin raise one person’s limit?",
      answer: "Not directly. Move them to Premium, or turn on extra usage.",
    },
  ],
};
