import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "claude-usage-tracker";

// "claude usage" is the largest search family the site can answer (about 100k–150k searches a month worldwide,
// reports/search-demand-google-trends-2026-12-11.md). "claude usage tracker" is rated easy in Ahrefs.
const images = {
  cli: shot(
    slug,
    "cli",
    "Terminal output of npx usejunction: tokens and estimated cost per day for Claude Code, Cursor and Codex on one machine, by model, with a total for the last 30 days",
    752,
    474,
  ),
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction's Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const CLAUDE_USAGE_TRACKER_POST: BlogPost = {
  slug,
  path: "/guides/claude-usage-tracker",
  title: "Claude Usage Tracker: See Your Tokens, Limits and Resets as You Work",
  seoTitle: "Claude Usage Tracker: See Tokens, Limits and Resets Live",
  description:
    "Four ways to track your Claude usage: Settings → Usage, /usage in Claude Code, and a free command for tokens, cost and 5-hour windows. Plus a whole-team view.",
  answer:
    "To track your Claude usage, open Settings → Usage on claude.ai for your current session and weekly limits and when each resets, or run /usage in Claude Code for the same bars plus an estimated cost for the session. Neither keeps history or shows tokens by day. For that, run npx usejunction@latest: it reads the usage Claude Code already writes on your machine and shows tokens and estimated cost by day, model and tool, and npx usejunction blocks shows your 5-hour windows. Nothing is uploaded and there is no account. To see everyone on a team, UseJunction’s dashboard shows each person’s 5-hour and weekly limit use.",
  takeaways: [
    "Settings → Usage on claude.ai shows your current session and weekly limits, and when each resets.",
    "In Claude Code, /usage shows the same limits plus an estimated cost and a breakdown of the session. /cost and /stats open the same screen.",
    "npx usejunction@latest shows tokens and estimated cost by day and model from your own machine. No account, nothing uploaded.",
    "npx usejunction blocks shows each 5-hour window and the pace of the one you’re in.",
    "None of Claude’s own screens shows a teammate’s limits. A team needs one place that collects everyone’s.",
  ],
  primaryKeyword: "claude usage tracker",
  secondaryKeywords: [
    "claude usage dashboard",
    "check claude usage",
    "how to see token usage in claude",
    "claude token usage",
    "claude code token usage",
    "claude code usage",
    "claude token counter",
    "claude usage monitor",
    "claude code usage tracker",
  ],
  topics: ["Claude", "Claude Code", "Usage limits", "CLI"],
  publishedAt: "2026-12-11",
  updatedAt: "2026-12-11",
  readingMinutes: 3,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.cli,
  socialImage: socialImage(slug, "Claude usage tracker: see your tokens, limits and resets as you work"),
  card: cardImage(slug, "Claude Code tokens and estimated cost by day in the terminal"),
  relatedPaths: [
    "/guides/when-does-claude-usage-reset",
    "/guides/claude-usage-credits",
    "/guides/claude-team-usage-limits",
    "/blog/check-claude-team-usage",
  ],
  steps: {
    title: "How to track your Claude usage",
    items: [
      {
        id: "settings-usage",
        title: "Check your limits on claude.ai",
        body: [text("Settings", true), text(" → "), text("Usage", true), text(". Your current session and week, and when each resets.")],
      },
      {
        id: "usage-command",
        title: "Or in Claude Code",
        body: [text("Run "), text("/usage", true), text(". The same limits, an estimated cost for this session, and what used it: skills, subagents, plugins and MCP servers.")],
      },
      {
        id: "tokens-by-day",
        title: "See tokens and cost by day",
        body: [text("Run "), text("npx usejunction@latest", true), text(". The last 30 days by tool and model, from the logs already on your machine.")],
        image: images.cli,
      },
      {
        id: "five-hour-window",
        title: "Watch the 5-hour window",
        body: [text("Run "), text("npx usejunction blocks --active", true), text(" for the window you’re in and its pace. "), text("npx usejunction statusline", true), text(" puts it in Claude Code’s status line.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "All of this is one person, on one machine.",
      body: [
        text("Settings → Usage shows your own limits right now, not last month and not your teammates’. UseJunction collects the same numbers from everyone’s laptop: who’s near a weekly limit, when it resets, and what each person used."),
      ],
      image: images.limits,
    },
    team: signUp("See my team’s usage"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See everyone’s Claude usage in one table.",
    primary: { label: "See my team’s usage", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "Where to see your Claude usage" },
    {
      type: "table",
      caption: "Where to see Claude usage, and what each place shows",
      captionHidden: true,
      columns: ["Where", "Shows", "History", "Other people"],
      rows: [
        ["Settings → Usage on claude.ai", "Session and weekly limits, reset times", "No, right now only", "No"],
        ["/usage in Claude Code", "Limits, estimated session cost, what used it", "No", "No"],
        ["npx usejunction", "Tokens and estimated cost by day, model and tool; 5-hour windows", "Yes, from your local logs", "No"],
        ["UseJunction dashboard", "Everyone’s 5-hour and weekly limit use, tokens and cost", "Yes", "Yes, the whole team"],
      ],
    },
    { type: "heading", text: "How do I see token usage in Claude?" },
    {
      type: "paragraph",
      content: [
        text("On claude.ai you can’t. Settings → Usage shows a percentage of your limit, not tokens. In Claude Code, "),
        text("/usage", true),
        text(" lists tokens by model for the current session. For tokens across days, run "),
        text("npx usejunction daily --tool claude", true),
        text(": input, output and cache tokens per day, with the models used."),
      ],
    },
    { type: "heading", text: "What the free command shows" },
    {
      type: "table",
      caption: "npx usejunction commands for tracking Claude usage",
      captionHidden: true,
      columns: ["Command", "What you get"],
      rows: [
        ["npx usejunction", "Every tool by day, last 30 days"],
        ["npx usejunction today", "Today only"],
        ["npx usejunction session", "Claude Code by session"],
        ["npx usejunction blocks", "Claude Code 5-hour windows, with the pace of the active one"],
        ["npx usejunction statusline", "One line for Claude Code’s status line"],
        ["npx usejunction monthly --breakdown", "Each month, with a line per model"],
      ],
    },
    {
      type: "paragraph",
      content: [
        text("Costs are estimated at API list prices from your local logs, so on a Pro, Max or Team plan they show what the same work would cost on the API, not your bill. It also reads Codex, Cursor, Copilot Chat and other tools on the same machine."),
      ],
    },
    { type: "heading", text: "Not an admin, but want the team view?" },
    {
      type: "paragraph",
      content: [
        text("On a Claude Team plan only Owners and Primary Owners can open Analytics, and even they can’t see anyone’s limits. "),
        text("They can export Claude Code activity and a spend report. To see everyone’s limits, someone sets up UseJunction once and each person runs one install command."),
      ],
    },
  ],
  faq: [
    {
      question: "Is there an official Claude usage tracker?",
      answer:
        "Partly. Settings → Usage on claude.ai and /usage in Claude Code show your current session and weekly limits and when they reset. Neither keeps a history or shows other people.",
    },
    {
      question: "Does npx usejunction send my usage anywhere?",
      answer:
        "No. It reads the usage files Claude Code and other tools already write on your machine and prints a report. There’s no account and nothing leaves the machine.",
    },
    {
      question: "Why doesn’t the cost match my Claude bill?",
      answer:
        "It’s an estimate at API list prices. On a Pro, Max or Team plan you pay a flat price, so the figure shows what the same work would cost on the API. Usage credits are billed at API rates, so for those it’s close.",
    },
    {
      question: "Can I see my teammates’ Claude usage?",
      answer:
        "Not in Claude. Team Owners can export Claude Code activity and, with usage credits on, a spend report, but nothing shows each person’s limits. UseJunction shows every person’s 5-hour and weekly limit use in one table.",
    },
  ],
};
