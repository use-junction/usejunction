import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "codexbar-for-teams";

const images = {
  people: shot(slug, "people", "UseJunction People page for Northwind Labs with the Invite teammates button, and each member with their machine, requests and plan use across their AI tools", 752, 500),
  limits: shot(slug, "limits", "UseJunction Claude page: each person's weekly and 5-hour limit use and when it resets; Priya is at 97% of her weekly limit", 752, 460),
  fleet: shot(slug, "fleet", "UseJunction Fleet page: each laptop, its operating system, agent version and when it last reported", 752, 473),
};

export const CODEXBAR_FOR_TEAMS_POST: BlogPost = {
  slug,
  path: "/blog/codexbar-for-teams",
  title: "CodexBar for Teams: See Codex and Claude Code Limits Across Your Whole Team",
  seoTitle: "CodexBar for Teams: See Every Developer’s Codex Limits",
  description:
    "CodexBar shows one developer their own Codex and Claude Code limits. How to see the same numbers for every developer on the team, on macOS and Windows.",
  answer:
    "CodexBar is a personal menu-bar app that shows one developer their own Codex, Claude Code and Cursor limits, reset times and spend. It has no team mode. To see the same numbers for a whole team, each developer runs a small agent that reads those numbers on their own laptop and reports them to one dashboard. In UseJunction that takes one command per person on macOS or Windows, and the dashboard shows everyone’s limits, when they reset, and which laptops have stopped reporting. Developers can keep CodexBar for their own quick check.",
  takeaways: [
    "CodexBar is for one developer on one Mac. It has no team or admin mode.",
    "A team needs the same numbers for everyone, with history, on macOS and Windows.",
    "Laptops that stop reporting must show up as missing, not as zero usage.",
  ],
  primaryKeyword: "CodexBar for teams",
  secondaryKeywords: [
    "CodexBar team",
    "CodexBar alternative for teams",
    "CodexBar for Windows",
    "Codex usage dashboard for teams",
    "Codex usage limits for my team",
    "Claude Code usage limits team",
    "team Codex rate limit monitor",
  ],
  topics: ["CodexBar", "Codex", "Claude Code", "Usage limits"],
  publishedAt: "2026-10-03",
  updatedAt: "2026-12-01",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.limits,
  socialImage: socialImage(slug, "CodexBar for teams: see Codex and Claude Code limits across your whole team"),
  card: cardImage(slug, "Each developer's Codex and Claude Code limit use"),
  relatedPaths: [
    "/guides/check-codex-usage-limits",
    "/guides/see-plan-usage-and-waste",
    "/guides/claude-team-usage-limits",
    "/compare/codexbar",
    "/blog/codeburn-alternative-for-teams",
    "/blog/codexbar-for-windows",
    "/for/codex",
  ],
  steps: {
    title: "How to see every developer’s limits",
    items: [
      {
        id: "invite",
        title: "Invite the team",
        body: [text("People", true), text(" → "), text("Invite teammates", true), text(". One email each.")],
        image: images.people,
      },
      {
        id: "install",
        title: "Each person installs the agent",
        body: [text("The one-line install from their invite, on macOS or Windows. It reads the same local numbers CodexBar does.")],
      },
      {
        id: "see-limits",
        title: "See everyone’s limits",
        body: [text("Each tool has a page. Claude’s lists every person’s weekly and 5-hour limit, how much is used, and when it resets.")],
        image: images.limits,
      },
      {
        id: "missing-laptops",
        title: "Spot laptops that went quiet",
        body: [text("Fleet", true), text(" shows when each machine last reported. No data isn’t the same as no use.")],
        image: images.fleet,
      },
    ],
  },
  conversion: {
    gap: {
      title: "CodexBar stops at one laptop.",
      body: [text("It answers “how much of my plan is left?” for one person, right now. A renewal needs everyone’s, over weeks. Keep CodexBar for the personal check.")],
    },
    team: signUp("See my team’s limits"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "One view of every developer’s limits.",
    primary: { label: "See my team’s limits", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "CodexBar or UseJunction?" },
    {
      type: "table",
      caption: "CodexBar compared to UseJunction",
      captionHidden: true,
      columns: ["", "CodexBar", "UseJunction"],
      rows: [
        ["For", "One developer", "The team lead, platform and finance"],
        ["Where", "Menu bar", "Dashboard"],
        ["Operating systems", "macOS (community Windows ports)", "macOS and Windows"],
        ["Limits and resets", "Yours, live", "Everyone’s, with history"],
        ["Seats and cost", "Your own spend", "Per person, tool and model"],
        ["Laptops not reporting", "Not shown", "Flagged"],
      ],
    },
  ],
  faq: [
    {
      question: "Is there a CodexBar for teams?",
      answer: "CodexBar has no team or admin mode. For a team, use a tool that collects the same numbers from every laptop, such as UseJunction.",
    },
    {
      question: "Does CodexBar work on Windows?",
      answer: "CodexBar is a macOS app. Community ports exist for Windows. UseJunction’s agent runs on both.",
    },
    {
      question: "Should developers stop using CodexBar?",
      answer: "No. CodexBar answers a developer’s own question. UseJunction answers the team’s. Running both is fine.",
    },
  ],
};
