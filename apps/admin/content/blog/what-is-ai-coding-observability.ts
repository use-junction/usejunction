import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "what-is-ai-coding-observability";

const images = {
  cost: shot(slug, "cost", "UseJunction Cost page for Northwind Labs: what each AI coding tool costs this month, seats and usage", 752, 573),
  adoption: shot(slug, "adoption", "UseJunction Adoption page: 6 of 6 people tried AI, $109 a month of paid seats unused, and a day-by-day grid of who used AI and which tools", 752, 507),
  overview: shot(slug, "overview", "UseJunction Overview: AI spend this month, $109 a month of idle seats, everyone using AI and every machine connected, and a What to do list", 752, 253),
};

export const AI_CODING_OBSERVABILITY_POST: BlogPost = {
  slug,
  path: "/blog/what-is-ai-coding-observability",
  title: "What Is AI Coding Observability? Visibility Before Control",
  seoTitle: "What Is AI Coding Observability? Visibility Before Control",
  description:
    "AI coding observability means monitoring adoption, cost, model use and plan limits across the AI coding tools a team already has, without watching developers.",
  answer:
    "AI coding observability is measuring how an engineering team uses its AI coding tools: who uses which tool (adoption), what it costs, which models run, what fails, and how much of each plan gets used. It doesn’t read prompts or code, or rank developers. Most teams adopted Cursor, Claude Code, Copilot and Codex before anyone owned them, so the first step is seeing what you have, before adding a gateway or policy.",
  takeaways: [
    "Five things to measure: adoption, cost, model usage, reliability and plan use.",
    "It isn’t developer monitoring: no prompts, code, keystrokes or rankings.",
    "See the stack before you control it. A gateway only sees traffic routed through it.",
  ],
  primaryKeyword: "AI coding observability",
  secondaryKeywords: ["what is AI coding observability", "AI coding tool visibility", "AI coding infrastructure monitoring"],
  topics: ["AI coding observability", "Cursor", "Claude Code", "Observability"],
  publishedAt: "2026-07-22",
  updatedAt: "2026-12-01",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.overview,
  socialImage: socialImage(slug, "What is AI coding observability? Visibility before control"),
  card: cardImage(slug, "A to-do list from AI coding usage: idle seats, quiet machines"),
  relatedPaths: [
    "/guides/see-team-ai-coding-usage",
    "/blog/see-my-teams-ai-spend",
    "/blog/ai-coding-observability-vs-jellyfish-dx-linearb",
    "/blog/what-is-tokenmaxxing",
  ],
  steps: {
    title: "Start with three questions",
    items: [
      {
        id: "what-we-pay",
        title: "What do we pay for?",
        body: [text("Every tool, plan and seat, and what each costs this month.")],
        image: images.cost,
      },
      {
        id: "who-uses-it",
        title: "Who uses it?",
        body: [text("Who uses AI each day, on which tools, and which paid seats sit unused.")],
        image: images.adoption,
      },
      {
        id: "what-breaks",
        title: "What keeps breaking?",
        body: [text("Machines that stop reporting, people stuck at a limit. "), text("Overview", true), text(" turns it into a to-do list.")],
        image: images.overview,
      },
    ],
  },
  conversion: {
    gap: {
      title: "A gateway sees only what you route through it.",
      body: [text("Not seats, not personal accounts, not the laptop that never connected. Start by seeing the whole stack, then decide what to control.")],
    },
    team: signUp("See my team’s AI stack"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See your AI coding stack before you control it.",
    primary: { label: "See my team’s AI stack", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "What it measures" },
    {
      type: "table",
      caption: "The five things AI coding observability measures",
      captionHidden: true,
      columns: ["Measure", "Answers"],
      rows: [
        ["Adoption", "Who uses which tool, and who stopped"],
        ["Cost", "What each tool costs, per person"],
        ["Model usage", "Which models run, and how much"],
        ["Reliability", "What fails, and which machines stopped reporting"],
        ["Plan use", "Who is near a limit, and whose seat is idle"],
      ],
    },
    { type: "heading", text: "What it isn’t" },
    {
      type: "table",
      caption: "What AI coding observability is compared with what it is not",
      captionHidden: true,
      columns: ["Not this", "Because"],
      rows: [
        ["Developer monitoring", "No prompts, code, keystrokes or rankings"],
        ["LLM observability", "That traces your own app’s model calls. This is the tools your engineers use."],
        ["A gateway", "A gateway controls traffic. This shows the whole stack first."],
      ],
    },
  ],
  faq: [
    {
      question: "What is AI coding observability?",
      answer: "Measuring adoption, cost, model usage, reliability and plan use across a team’s AI coding tools, without reading prompts or code.",
    },
    {
      question: "Is AI coding observability the same as developer monitoring?",
      answer: "No. It looks at tools, plans and spend, not at what a person types or how fast they work.",
    },
    {
      question: "Do I need a gateway or proxy first?",
      answer: "No. A small agent on each laptop is enough to see the stack. Add a gateway later if a real problem calls for one.",
    },
  ],
};
