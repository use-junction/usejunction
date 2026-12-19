import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "claude-enterprise-analytics-api";

const images = {
  export: shot(
    "check-claude-team-usage",
    "claude-code-export",
    "The Team table on Claude's Claude Code analytics page, listing each member with lines this month, and the Export button outlined",
    752,
    332,
  ),
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction's Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const CLAUDE_ENTERPRISE_ANALYTICS_API_POST: BlogPost = {
  slug,
  path: "/guides/claude-enterprise-analytics-api",
  title: "Claude Analytics API: What It Covers, Who Gets It, and What Team Plans Can Use",
  // No seoTitle: this page gets search traffic with its live title and description, so both stay (tests/seo-live-pages.test.ts).
  description:
    "The Claude Enterprise Analytics API returns per-person usage and cost. Here’s how to get a key, what it includes, and the options if you’re on the Team plan.",
  answer:
    "The Claude Enterprise Analytics API returns daily per-person engagement, token usage and cost across Claude chat, Claude Code, Cowork and Claude Design. It’s Enterprise only. The Primary Owner turns it on under Organization settings → API and creates a key with the read:analytics scope. Team plans have no analytics API: the closest thing is the spend report CSV and the Claude Code export, downloaded by hand. Organizations that pay for Claude Code through the Claude Console can use the separate Claude Code Analytics API with an Admin API key.",
  takeaways: [
    "The Analytics API is Enterprise only, and only the Primary Owner can create a key (read:analytics scope).",
    "It returns daily rows per person, organization summaries, and a cost report in USD.",
    "Team plans have no API. Use the CSV exports, Claude Code’s OpenTelemetry, or an agent that reports per person.",
  ],
  primaryKeyword: "claude analytics api",
  secondaryKeywords: [
    "claude team analytics api",
    "claude analytics api key",
    "claude analytics api enterprise",
    "claude analytics api key",
    "claude team plan usage api",
    "claude analytics api documentation",
    "claude code analytics api",
  ],
  topics: ["Claude", "Claude Enterprise", "Usage analytics", "API"],
  publishedAt: "2026-10-20",
  updatedAt: "2026-12-01",
  readingMinutes: 3,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.limits,
  socialImage: socialImage(slug, "Claude Analytics API: what it covers, who gets it, and what Team plans can use"),
  card: cardImage(slug, "Claude Code analytics: each member's lines this month, with Export"),
  relatedPaths: [
    "/blog/check-claude-team-usage",
    "/guides/claude-team-usage-limits",
    "/guides/track-ai-team-spend",
    "/guides/see-team-ai-coding-usage",
  ],
  steps: {
    // The live guide's question heading; it ranks with it.
    title: "How do I get an Enterprise Analytics API key?",
    items: [
      {
        id: "check-plan",
        title: "Check your plan",
        body: [text("Enterprise only. On Team, use the "), text("Export", true), text(" buttons in Analytics instead.")],
        image: images.export,
      },
      {
        id: "primary-owner",
        title: "Sign in as the Primary Owner",
        body: [text("Owners and Admins don’t see the page.")],
      },
      {
        id: "create-key",
        title: "Turn it on and create a key",
        body: [text("Organization settings", true), text(" → "), text("API", true), text(". Turn on the "), text("Analytics API", true), text(" and create a key with "), text("read:analytics", true), text(".")],
      },
      {
        id: "read-data",
        title: "Read it by UTC day",
        body: [text("A field that comes back "), text("null", true), text(" before its start date means no data, not zero.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "On Team, there’s no API at all.",
      body: [text("Just CSVs, a day behind, downloaded by hand. UseJunction has an API on any plan, and adds what neither plan shows: each person’s weekly and 5-hour limit use.")],
      image: images.limits,
    },
    team: signUp("Get per-person data"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Per-person Claude data without an Enterprise contract.",
    primary: { label: "Get per-person data", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "Enterprise vs Team: usage data you can get" },
    {
      type: "table",
      caption: "Usage data you can get from Claude on each plan",
      captionHidden: true,
      columns: ["", "Enterprise", "Team", "Claude Console"],
      rows: [
        ["API", "Analytics API, read:analytics key", "None", "Claude Code Analytics API, Admin API key"],
        ["Per-person spend", "CSV and API", "CSV only, up to 90 days", "Claude Code only"],
        ["Limit use per person", "No", "No", "No"],
      ],
    },
    { type: "heading", text: "What does the API return?" },
    {
      type: "table",
      caption: "What the Claude Enterprise Analytics API returns",
      captionHidden: true,
      columns: ["Report", "What’s in it"],
      rows: [
        ["Per person, per day", "Chat messages and conversations, Claude Code sessions, commits, pull requests, lines changed, Cowork sessions, connector and skill activity"],
        ["Organization summary", "Daily, weekly and monthly active users, and seat adoption"],
        ["Cost and usage", "Tokens and spend in USD, by model, product, user or group"],
      ],
    },
    {
      type: "paragraph",
      content: [text("Data is grouped by UTC day. Some fields only start from a certain date and come back as null before that, which isn’t the same as zero.")],
    },
    { type: "heading", text: "Which Claude plans have an analytics API?" },
    {
      type: "list",
      items: [
        [text("Enterprise: ", true), text("the Claude Enterprise Analytics API, covering everything in your claude.ai organization.")],
        [text("Claude Console (API billing): ", true), text("the Claude Code Analytics API, with an Admin API key. Daily per-user Claude Code metrics only.")],
        [text("Team: ", true), text("neither. The spend report CSV is the closest thing, and you download it by hand.")],
      ],
    },
    { type: "heading", text: "What if I’m on the Team plan?" },
    {
      type: "list",
      items: [
        [text("Export the spend report ", true), text("from Analytics each month. It covers up to 90 days, per person and per model, when extra usage is on.")],
        [text("Turn on OpenTelemetry for Claude Code ", true), text("(set CLAUDE_CODE_ENABLE_TELEMETRY=1 through managed settings) and send metrics to your own collector. It takes setup and only covers Claude Code.")],
        [text("Use UseJunction. ", true), text("A small agent on each machine reports seat type, 5-hour and weekly limit use and estimated cost, with an API, without an Enterprise contract.")],
      ],
    },
  ],
  faq: [
    {
      question: "Does the Claude Team plan have an analytics API?",
      answer: "No. The Analytics API is Enterprise only. Team plans can export the spend report CSV from Analytics.",
    },
    {
      question: "Who can create a Claude Analytics API key?",
      answer: "Only the Primary Owner of an Enterprise organization, with the read:analytics scope.",
    },
    {
      question: "Is the Claude Code Analytics API the same thing?",
      answer:
        "No. The Claude Code Analytics API is for organizations on the Claude Console (API billing) and covers Claude Code only. It uses an Admin API key.",
    },
  ],
};
