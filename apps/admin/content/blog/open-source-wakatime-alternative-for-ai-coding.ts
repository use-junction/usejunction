import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "open-source-wakatime-alternative-for-ai-coding";

const images = {
  fleet: shot(slug, "fleet", "UseJunction Fleet page for Northwind Labs: each laptop, its operating system, agent version and when it last reported", 752, 473),
  usage: shot(slug, "usage", "UseJunction Usage page: this cycle's plan use for Claude (97%), Cursor (84%) and ChatGPT (71%) with estimated cost per tool, and the top models by requests", 752, 390),
};

export const OPEN_SOURCE_WAKATIME_ALTERNATIVE_POST: BlogPost = {
  slug,
  path: "/guides/open-source-wakatime-alternative-for-ai-coding",
  title: "Open-Source WakaTime Alternative for AI Coding Teams",
  seoTitle: "Open-Source WakaTime Alternative for AI Coding Teams",
  description:
    "Want an open-source WakaTime alternative because your team codes with AI now? What UseJunction tracks instead of editor time, and how to set it up.",
  answer:
    "If you’re looking for an open-source WakaTime alternative because your team now codes with Cursor, Claude Code, Codex and Copilot, UseJunction tracks the AI side: which tools and models each person uses, how much of each plan, and what it costs. It doesn’t track hours in the editor, so it isn’t a drop-in WakaTime replacement. It’s open source under the UseJunction Community License: self-host it, or use the hosted version. If you also need hours per project, run both.",
  takeaways: [
    "WakaTime measures time in the editor. UseJunction measures AI tool use, plans and cost.",
    "Self-host it under the UseJunction Community License, or use the hosted version.",
    "If you need hours per project too, keep a time tracker alongside.",
  ],
  primaryKeyword: "open source wakatime alternative",
  secondaryKeywords: [
    "WakaTime alternative for AI coding tools",
    "open source developer activity dashboard AI",
    "team coding insights open source",
    "self-hosted AI coding usage dashboard",
  ],
  topics: ["WakaTime", "Open source", "Self-hosted", "AI coding observability"],
  publishedAt: "2026-07-19",
  updatedAt: "2026-12-01",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.usage,
  socialImage: socialImage(slug, "Open-source WakaTime alternative for AI coding teams"),
  card: cardImage(slug, "AI coding usage by tool and model"),
  relatedPaths: [
    "/guides/see-team-ai-coding-usage",
    "/blog/what-is-ai-coding-observability",
    "/compare/wakatime",
  ],
  steps: {
    title: "How to set it up",
    items: [
      {
        id: "host",
        title: "Pick hosted or self-hosted",
        body: [text("Sign up, or run it on your own servers from the GitHub repo.")],
      },
      {
        id: "install",
        title: "Each person installs the agent",
        body: [text("The one-line install from their invite, on macOS or Windows. "), text("Fleet", true), text(" shows each laptop as it connects.")],
        image: images.fleet,
      },
      {
        id: "usage",
        title: "Open Usage",
        body: [text("Each tool’s plan use this cycle, what it costs, and the top models.")],
        image: images.usage,
      },
    ],
  },
  conversion: {
    gap: {
      title: "Editor time doesn’t tell you what AI costs.",
      body: [text("An hour in Cursor can be ten cents or ten dollars. What matters now is the tool, the plan and the bill.")],
    },
    team: signUp("Try it free"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Track the AI side of coding.",
    primary: { label: "Try it free", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "WakaTime or UseJunction?" },
    {
      type: "table",
      caption: "WakaTime compared to UseJunction",
      captionHidden: true,
      columns: ["", "WakaTime", "UseJunction"],
      rows: [
        ["Measures", "Time in the editor, by project and language", "AI tool, model, plan and cost use"],
        ["Seats and limits", "No", "Yes"],
        ["Personal vs company accounts", "No", "Yes"],
        ["Use it when", "You need hours per project", "You need AI usage, seats and spend"],
      ],
    },
  ],
  faq: [
    {
      question: "Is UseJunction a WakaTime clone?",
      answer: "No. It doesn’t track editor time. It tracks AI coding tools, plans and cost.",
    },
    {
      question: "Can I self-host it?",
      answer: "Yes, under the UseJunction Community License.",
    },
    {
      question: "Can I run both?",
      answer: "Yes. They measure different things and don’t conflict.",
    },
  ],
};
