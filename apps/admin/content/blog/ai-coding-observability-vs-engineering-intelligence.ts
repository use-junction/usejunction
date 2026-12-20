import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "ai-coding-observability-vs-jellyfish-dx-linearb";

const images = {
  overview: shot(slug, "overview", "UseJunction Overview for Northwind Labs: AI spend this month and idle seats across Cursor, Claude, Copilot and Codex, with their monthly cost", 752, 253),
  people: shot(slug, "people", "UseJunction People page: each member's plan use across their AI coding tools", 752, 507),
};

export const AI_CODING_OBSERVABILITY_VS_EI_POST: BlogPost = {
  slug,
  path: "/blog/ai-coding-observability-vs-jellyfish-dx-linearb",
  title: "Cursor Seat Waste & AI Coding Observability: UseJunction vs Jellyfish, DX, and LinearB",
  seoTitle: "Cursor Seat Waste: UseJunction vs Jellyfish, DX and LinearB",
  description:
    "How to find wasted Cursor seats across a team, and where Jellyfish, DX and LinearB fit. They answer different questions; this one is about AI coding tools.",
  answer:
    "To find wasted Cursor seats, compare paid seats with real use per person, next to their Claude, Copilot and Codex use, because the person with an idle Cursor seat often lives in another tool. Cursor’s admin shows Cursor only. Jellyfish, DX and LinearB answer different questions: investment allocation, developer experience, and delivery speed. AI coding observability tools such as UseJunction answer which AI tools, seats and models the team uses and what they cost.",
  takeaways: [
    "Idle Cursor seats often belong to people who moved to another tool, so look at every tool together.",
    "LinearB is for delivery speed, DX for developer experience, Jellyfish for investment allocation.",
    "AI coding observability is for AI tool usage, seats, limits and cost.",
  ],
  primaryKeyword: "Cursor seat utilization",
  secondaryKeywords: [
    "are we wasting Cursor Pro seats",
    "how to see Cursor plan usage for my team",
    "AI coding observability",
    "Jellyfish alternative",
    "DX alternative",
    "LinearB alternative",
    "AI coding tool cost monitoring",
  ],
  topics: ["Cursor", "Seat utilization", "AI coding observability", "Engineering intelligence"],
  publishedAt: "2026-07-25",
  updatedAt: "2026-12-01",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.overview,
  socialImage: socialImage(slug, "Cursor seat waste and AI coding observability: UseJunction vs Jellyfish, DX and LinearB"),
  card: cardImage(slug, "Idle AI coding seats across tools, with their monthly cost"),
  relatedPaths: [
    "/guides/see-plan-usage-and-waste",
    "/blog/what-is-ai-coding-observability",
    "/compare/engineering-intelligence",
    "/blog/what-is-tokenmaxxing",
  ],
  steps: {
    title: "How to find wasted Cursor seats",
    items: [
      {
        id: "every-tool",
        title: "Look at every tool together",
        body: [text("Overview", true), text(": idle seats across Cursor, Claude, Copilot and Codex, and what they cost a month.")],
        image: images.overview,
      },
      {
        id: "per-person",
        title: "Find the person",
        body: [text("People", true), text(": each person’s plan use, tool by tool. An idle Cursor seat next to a busy Claude one is a switch, not a slacker.")],
        image: images.people,
      },
      {
        id: "decide",
        title: "Cancel or move the seat",
        body: [text("Before renewal, not after.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "Jellyfish, DX and LinearB don’t answer this.",
      body: [text("They measure investment, developer experience and delivery. None shows seat use per AI tool.")],
    },
    team: signUp("Find my idle seats"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Find idle AI coding seats across every tool.",
    primary: { label: "Find my idle seats", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "Which tool answers which question" },
    {
      type: "table",
      caption: "Which tool to look at for each engineering question",
      captionHidden: true,
      columns: ["Your question", "Look at"],
      rows: [
        ["“Pull requests sit for three days”", "LinearB: cycle time and review bottlenecks"],
        ["“Developers are frustrated”", "DX: developer experience surveys"],
        ["“The board wants R&D allocation”", "Jellyfish: investment and capitalization"],
        ["“Our Cursor and Claude bills are huge”", "UseJunction: AI tool usage, seats and cost"],
      ],
    },
  ],
  faq: [
    {
      question: "How do I see Cursor plan usage for my whole team?",
      answer: "Cursor’s admin shows Cursor. To see it next to Claude, Copilot and Codex, collect usage from each laptop.",
    },
    {
      question: "Are we wasting Cursor Pro seats?",
      answer: "Count seats with no use in the last 30 days on laptops that are still reporting. That’s the waste.",
    },
    {
      question: "How is UseJunction different from Jellyfish, DX or LinearB?",
      answer: "They measure delivery, experience and investment. UseJunction measures AI coding tools: who uses which, how much, and what it costs.",
    },
  ],
};
