import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "see-team-ai-coding-usage";

const images = {
  usage: shot(slug, "usage", "UseJunction Usage page for Northwind Labs: this cycle's plan use for Claude (97%), Cursor (84%) and ChatGPT (71%) with estimated cost per tool, and the top models by requests", 752, 390),
  adoption: shot(slug, "adoption", "UseJunction Adoption page: 6 of 6 people tried AI, $109 a month of paid seats unused, and a day-by-day grid of who used AI and which tools", 752, 507),
  person: shot(slug, "person", "Priya's page in UseJunction: estimated API value, tokens, her Claude Team seat, and plan pace with Claude at 97% and Cursor at 1%", 752, 577),
};

export const SEE_TEAM_AI_CODING_USAGE_POST: BlogPost = {
  slug,
  path: "/guides/see-team-ai-coding-usage",
  title: "See Your Team’s AI Usage Across Every AI Coding Tool",
  // "see my team's AI usage" is the search; naming the tools keeps it from reading as Microsoft Teams.
  seoTitle: "See Your Team’s AI Usage: Claude Code, Cursor and Copilot",
  description:
    "See your team’s AI usage: which AI coding tools and models each person uses, who is active each week, and what it costs, without changing how anyone works.",
  answer:
    "To see your team’s AI usage across coding tools, collect the numbers from each developer’s laptop instead of from each vendor. In UseJunction, every person runs one command, then Usage shows requests, tokens and cost by tool and model, Adoption shows who used AI each week and who stopped, and each person’s page shows their own tools and plans. It reads usage numbers only, never prompts, code or keystrokes, and developers keep their own editors and tools.",
  takeaways: [
    "Collect usage from each laptop, not from each vendor, to see every tool in one place.",
    "Usage shows tools and models. Adoption shows who is active each week, and who stopped.",
    "It reads usage numbers only: no prompts, code, keystrokes or screenshots.",
  ],
  primaryKeyword: "see my team's AI usage",
  secondaryKeywords: [
    "see my team's coding insights AI",
    "team AI usage dashboard",
    "team AI coding activity",
    "Cursor Claude Copilot usage dashboard",
    "developer AI tool adoption",
    "AI coding tool usage by team",
    // A few hundred searches a month each (Google Trends, 2026-12-17), and none was on the site.
    "Claude Code team usage",
    "Codex team usage",
    "Claude Code spend",
  ],
  topics: ["Usage analytics", "Adoption", "Cursor", "Claude Code", "Copilot", "Codex"],
  publishedAt: "2026-07-19",
  updatedAt: "2026-12-19",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.usage,
  socialImage: socialImage(slug, "See your team's AI coding tool usage"),
  card: cardImage(slug, "AI coding usage by tool and model"),
  relatedPaths: [
    "/guides/see-plan-usage-and-waste",
    "/blog/what-is-ai-coding-observability",
    "/guides/personal-vs-company-api-keys",
    "/blog/codeburn-alternative-for-teams",
    "/guides/grok-build-usage-limits",
  ],
  steps: {
    title: "How to see what your team uses",
    items: [
      {
        id: "usage",
        title: "Open Usage",
        body: [text("How much of each plan is used this cycle, what it would cost at API prices, and the top models.")],
        image: images.usage,
      },
      {
        id: "adoption",
        title: "Check who’s using it",
        body: [text("Adoption", true), text(" shows who used AI each day, with which tools, and the paid seats they leave unused.")],
        image: images.adoption,
      },
      {
        id: "one-person",
        title: "Open one person",
        body: [text("People", true), text(" → "), text("See Usage", true), text(". Their seats, tokens, and how fast each plan is being used.")],
        image: images.person,
      },
    ],
  },
  conversion: {
    gap: {
      title: "Each vendor shows its own tool.",
      body: [text("Your team uses four. And nobody’s admin shows the developer on a personal plan.")],
    },
    team: signUp("See my team’s usage"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Every AI coding tool, one view.",
    primary: { label: "See my team’s usage", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "What it reads, and what it doesn’t" },
    {
      type: "table",
      caption: "What UseJunction's agent reads and what it never reads",
      captionHidden: true,
      columns: ["Reads", "Never reads"],
      rows: [
        ["Tool, model, requests, tokens, cost", "Prompts or code"],
        ["Plan, seat and limit use", "Keystrokes or screenshots"],
        ["Which account is logged in", "Browser activity"],
        ["Machine and agent health", "Network traffic"],
      ],
    },
  ],
  faq: [
    {
      question: "How do I see my team’s AI usage?",
      answer:
        "Each person runs one command, then Usage shows every AI coding tool and model your team uses, Adoption shows who used AI each week, and each person’s page shows their own plans. Each vendor’s admin page only shows its own tool.",
    },
    {
      question: "How do I see Claude Code usage and spend for my whole team?",
      answer:
        "Each developer runs one command and signs in. Usage then shows Claude Code requests, tokens and estimated cost for the team and per person. Claude’s admin pages show Claude only, and miss anyone on a personal plan.",
    },
    {
      question: "How do I see Codex usage for my team?",
      answer:
        "The same way. Codex usage is read from each developer’s machine, so it shows per person beside Claude Code, Cursor and Copilot. A ChatGPT workspace admin sees totals, not each person’s Codex use.",
    },
    {
      question: "Is this a time tracker?",
      answer: "No. It shows which AI tools, models and plans are used and what they cost, not hours in the editor.",
    },
    {
      question: "Do developers need to change how they work?",
      answer: "No. They run one command and keep their own tools.",
    },
    {
      question: "Which tools does it cover?",
      answer: "Claude Code, Cursor, Codex, Copilot and local models such as Ollama, among others.",
    },
  ],
};
