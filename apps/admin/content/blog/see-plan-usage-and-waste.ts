import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "see-plan-usage-and-waste";

const images = {
  overview: shot(slug, "overview", "UseJunction Overview for Northwind Labs: AI spend this month, idle seats with their monthly cost, and a list of what to do", 752, 253),
  people: shot(slug, "people", "UseJunction People page: each member with their plan use across Claude, Cursor, Copilot and Codex", 752, 507),
  cost: shot(slug, "cost", "UseJunction Cost page: seats and usage charges for each AI coding tool, with unused seats marked", 752, 573),
};

export const SEE_PLAN_USAGE_AND_WASTE_POST: BlogPost = {
  slug,
  path: "/guides/see-plan-usage-and-waste",
  title: "How to See AI Coding Plan Usage and Seat Waste",
  seoTitle: "How to See AI Coding Plan Usage and Seat Waste",
  description:
    "Find the Cursor, Claude, Copilot and Codex seats nobody uses, and the people who keep hitting their limits, before the next renewal.",
  answer:
    "To see AI coding plan usage and seat waste, compare what you pay for with what each person uses, across every tool at once. In UseJunction, Overview shows idle seats and what they cost each month, People shows each person’s plan use across Claude, Cursor, Copilot and Codex, and Cost splits seat charges from usage charges per tool. Check that a quiet seat’s laptop is still reporting before you cancel it, because missing data looks the same as no use.",
  takeaways: [
    "A seat count isn’t usage. Compare paid seats with real use, per person and per tool.",
    "People near their limit most weeks need a bigger plan. People near 0% need no seat.",
    "Rule out laptops that stopped reporting before you cancel anything.",
  ],
  primaryKeyword: "how to see plan usage AI coding team",
  secondaryKeywords: [
    "Cursor seat utilization",
    "Claude Code plan usage",
    "wasting Cursor Pro seats",
    "AI coding seat waste",
    "AI coding quota pressure",
  ],
  topics: ["Seat utilization", "Plan usage", "Cursor", "Claude Code", "Copilot"],
  publishedAt: "2026-07-19",
  updatedAt: "2026-12-01",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.overview,
  socialImage: socialImage(slug, "How to see AI coding plan usage and seat waste"),
  card: cardImage(slug, "Idle seats and their monthly cost"),
  relatedPaths: [
    "/blog/see-my-teams-ai-spend",
    "/blog/ai-coding-observability-vs-jellyfish-dx-linearb",
    "/guides/claude-premium-vs-standard-seat",
    "/solutions/ai-coding-seat-utilization",
    "/guides/grok-build-usage-limits",
    "/guides/copilot-ai-credits",
  ],
  steps: {
    title: "How to find idle seats",
    items: [
      {
        id: "overview",
        title: "Start at Overview",
        body: [text("Idle seats", true), text(" is what you pay each month for seats nobody used in 30 days.")],
        image: images.overview,
      },
      {
        id: "per-person",
        title: "Check plan use per person",
        body: [text("People", true), text(" shows each person’s plan use, tool by tool. Near 0% is a seat to reclaim.")],
        image: images.people,
      },
      {
        id: "per-tool",
        title: "Find the renewal to cut",
        body: [text("Cost", true), text(" splits seats from usage charges for each tool.")],
        image: images.cost,
      },
      {
        id: "not-reporting",
        title: "Rule out quiet laptops",
        body: [text("Fleet", true), text(" shows machines that stopped reporting. Fix those before you judge the seat.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "Vendor admins show one tool at a time.",
      body: [text("Cursor’s shows Cursor. Claude’s shows Claude. Neither shows the person paying for both and using one.")],
    },
    team: signUp("Find my idle seats"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Find idle seats before the renewal.",
    primary: { label: "Find my idle seats", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "What to do with each finding" },
    {
      type: "table",
      caption: "What to do about each kind of seat finding",
      captionHidden: true,
      columns: ["What you see", "Do"],
      rows: [
        ["No use in 30 days", "Reclaim or cancel the seat before renewal"],
        ["Near the limit most weeks", "Move them to a bigger plan"],
        ["Two overlapping seats, one used", "Cancel the one they don’t use"],
        ["Laptop not reporting", "Fix the agent first, then decide"],
      ],
    },
  ],
  faq: [
    {
      question: "Can I see Cursor plan usage for my whole team?",
      answer: "Yes. With each laptop connected, Cursor use shows per person next to their Claude, Copilot and Codex use.",
    },
    {
      question: "Does this watch developers’ work?",
      answer: "No. It reads usage numbers: tool, model, tokens, cost and plan state. No keystrokes, screenshots, prompts or code.",
    },
    {
      question: "How do I spot wasted seats?",
      answer: "Look for paid seats with no use in 30 days on a laptop that is still reporting.",
    },
  ],
};
