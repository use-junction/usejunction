import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";
import { USER_LIMIT_FREE } from "@/lib/saas-billing/entitlements";

const text = (value: string, strong = false) => ({ text: value, strong });

// Step images are plain crops from blog-src/check-claude-team-usage/, made by scripts/frame-screenshots.mjs.
// Width and height are the size each one is shown at (the files are twice that), so the UI text stays readable.
// The Claude screens and the UseJunction screen show the same example team (Northwind Labs).
const images = {
  menu: {
    src: "/blog/check-claude-team-usage/menu-analytics.webp",
    alt: "The Claude account menu opened from the initials in the bottom-left corner, with Analytics outlined between Organization settings and Language",
    width: 272,
    height: 408,
  },
  overview: {
    src: "/blog/check-claude-team-usage/analytics-overview.webp",
    alt: "Claude Analytics overview on a Team plan: 3 weekly active members out of 4 seats, an active members chart, and a Members table with chats per person",
    width: 752,
    height: 526,
  },
  export: {
    src: "/blog/check-claude-team-usage/claude-code-export.webp",
    alt: "The Team table on Claude's Claude Code analytics page, listing each member with lines this month, and the Export button outlined",
    width: 752,
    height: 332,
  },
  limits: {
    src: "/blog/check-claude-team-usage/usejunction-limits.webp",
    alt: "UseJunction's Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    width: 752,
    height: 470,
  },
  social: {
    src: "/blog/check-claude-team-usage/social.png",
    alt: "How to check your team's usage in the Claude admin",
    width: 1200,
    height: 630,
  },
} as const;

export const CHECK_CLAUDE_TEAM_USAGE_POST: BlogPost = {
  slug: "check-claude-team-usage",
  path: "/blog/check-claude-team-usage",
  title: "How to Check Your Team’s Usage in Claude Admin (and Pick the Right Seat for Each Person)",
  // No seoTitle: this page ranks with its full title and description, so both stay as they are live.
  description:
    "Where Claude Team and Enterprise admins find usage analytics, how to export the per-person spend report, what the Team plan won’t show you, and how to decide between Standard and Premium seats.",
  answer:
    "To check your team’s usage in Claude, sign in as an Owner or Primary Owner, click your initials in the bottom-left corner, and choose Analytics. You’ll see active members, usage by product, and a Claude Code page at claude.ai/analytics/claude-code. For a per-person breakdown, open the Claude Code page and click Export, or, if your organization has extra usage turned on, scroll to “How much is Claude costing?” and click Export spend report. The Team plan has no per-member analytics view and no Analytics API, so it can’t tell you how close each person gets to their usage limits.",
  takeaways: [
    "Usage lives under your initials → Analytics. On Team, only Owners and Primary Owners can open it.",
    "Per-person numbers come from two CSV exports: the Claude Code table, and the spend report if extra usage is on. Both are a day behind.",
    "Nothing in the admin shows how close each person gets to their 5-hour or weekly limit, and that’s what you need to pick Standard or Premium.",
  ],
  primaryKeyword: "check team usage claude admin",
  secondaryKeywords: [
    "claude team usage",
    "claude team usage analytics",
    "claude admin usage",
    "check claude team usage",
    "claude see usage per user",
    "claude team see usage by user",
    "claude team check member usage",
    "claude see team member usage",
    "claude team view usage",
    "claude teams token usage",
    "can admins see my claude code prompts",
    "claude team plan usage limit",
    "claude premium vs standard seat",
    "claude team standard usage limits",
    "claude for startups team plan",
  ],
  topics: ["Claude", "Claude Code", "Claude Team", "Usage analytics", "Seat utilization"],
  publishedAt: "2026-10-20",
  updatedAt: "2026-12-11",
  readingMinutes: 5,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.limits,
  socialImage: images.social,
  card: { src: "/blog/check-claude-team-usage/card.webp", alt: "Claude Analytics: weekly active members against seats, and chats per person", width: 720, height: 450 },
  relatedPaths: [
    "/guides/claude-usage-tracker",
    "/guides/claude-premium-vs-standard-seat",
    "/guides/claude-team-usage-limits",
    "/guides/claude-usage-credits",
    "/guides/claude-enterprise-analytics-api",
    "/guides/see-plan-usage-and-waste",
    "/solutions/ai-coding-seat-utilization",
  ],
  steps: {
    // The question the post ranked for as an H2 since October; keep it.
    title: "Where is team usage in the Claude admin?",
    items: [
      {
        id: "open-analytics",
        title: "Open Analytics",
        body: [text("Click "), text("your initials", true), text(", then "), text("Analytics", true), text(". Not in the menu? You’re not an Owner.")],
        image: images.menu,
      },
      {
        id: "who-is-active",
        title: "See who’s active",
        body: [text("Weekly active members against paid seats. The "), text("Members", true), text(" table lists chats per person.")],
        image: images.overview,
      },
      {
        id: "export-per-person",
        title: "Export Claude Code usage",
        body: [text("Claude Code", true), text(" → "), text("Export", true), text(". One row per person: lines this month, a day behind.")],
        image: images.export,
      },
      {
        id: "spend-report",
        title: "Export spend",
        body: [text("Overview → "), text("How much is Claude costing?", true), text(" → "), text("Export spend report", true), text(". Only there when extra usage is on.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "None of this shows who’s hitting their limit.",
      body: [
        text("That number decides Standard or Premium. Same team in UseJunction: Priya has a third of Elena’s chats and is at 97% of her weekly limit. Elena is at 6%."),
      ],
      image: images.limits,
    },
    team: {
      link: { label: "See my team’s limits", href: siteConfig.signupUrl },
      note: `Free for your first ${USER_LIMIT_FREE} seats. Each person installs a small agent that reads usage numbers only, never prompts or code.`,
      source: { label: "The code is on GitHub.", href: siteConfig.githubUrl },
    },
    command: { lead: "Just you?", value: "npx usejunction@latest", note: "No account." },
    emailInstallLink: true,
  },
  cta: {
    title: "See who’s hitting their limit.",
    primary: { label: "See my team’s limits", href: siteConfig.signupUrl },
  },
  // The six questions the live page has carried in its FAQ markup since October, word for word.
  faq: [
    {
      question: "Where do I see team usage in Claude?",
      answer:
        "Click your initials in the bottom-left corner of claude.ai and choose Analytics. On the Team plan you need to be an Owner or Primary Owner. On Enterprise, Admins can see it too, except for spend.",
    },
    {
      question: "Can I see how much each person on my Claude Team plan uses?",
      answer:
        "Partly. The Claude Code page exports lines of code per person. If extra usage is turned on, the spend report CSV adds requests, tokens, and spend per person and per model. Neither shows how close someone gets to their 5-hour or weekly limit.",
    },
    {
      question: "Why can’t I find Member analytics on my Team plan?",
      answer:
        "Member analytics is only available to Enterprise organizations on usage-based billing. The toggle doesn’t appear on Team or seat-based Enterprise.",
    },
    {
      question: "Does the Claude Team plan have a usage API?",
      answer:
        "No. The Claude Enterprise Analytics API is Enterprise only. Teams that pay for Claude through the Claude Console (API billing) can use the separate Claude Code Analytics API with an Admin API key.",
    },
    {
      question: "How do I know if someone needs a Premium seat?",
      answer:
        "Look at how often they hit their limits. If someone runs into their weekly limit most weeks, or regularly buys extra usage, a Premium seat is likely cheaper than the friction. If they rarely use half their weekly allowance, Standard is enough.",
    },
    {
      question: "How current is the data in Claude Analytics?",
      answer: "Spend data refreshes once a day, so the newest numbers are from yesterday. Claude Code usage also refreshes daily.",
    },
  ],
  // The walkthrough above is what most readers need. Below the decision tables, the reference sections the
  // page has ranked with since October: same questions as headings, same facts, shorter sentences.
  blocks: [
    { type: "heading", text: "Should each person get a Standard or Premium seat?" },
    {
      type: "table",
      caption: "Which seat to give someone, by what you see",
      captionHidden: true,
      columns: ["What you see", "Seat"],
      rows: [
        ["Hits the weekly limit most weeks", "Premium"],
        ["Hits the 5-hour limit, not the weekly one", "Standard"],
        ["Uses under half the weekly allowance", "Standard, or no seat"],
        ["Buys extra usage every month", "Premium, if extra usage costs more than the price gap"],
      ],
    },
    { type: "paragraph", content: [text("Look at a few weeks before deciding. One big week from a launch or a migration isn’t a pattern.")] },
    { type: "heading", text: "What each admin shows" },
    {
      type: "table",
      caption: "What you can see about each person in the Claude Team admin, the Claude Enterprise admin and UseJunction",
      captionHidden: true,
      columns: ["", "Claude Team admin", "Claude Enterprise admin", "UseJunction"],
      rows: [
        ["Tokens and spend per person", "Spend report CSV, only with extra usage on", "Yes, CSV and API", "Estimated, per tool and model"],
        ["Claude Code activity per person", "Export from the Claude Code page", "Export and API", "Yes"],
        ["Seat type per person", "Members list", "Members list", "Yes, next to limit use"],
        ["5-hour and weekly limit use", "No", "No", "Yes, over time"],
        ["Member analytics view", "No", "Usage-based billing only", "Yes"],
        ["API or raw data", "No", "Yes", "Yes"],
        ["Personal accounts outside the org", "No", "No", "Yes"],
      ],
    },
    { type: "heading", text: "How do I see usage per person?" },
    {
      type: "paragraph",
      content: [
        text("There is no usage-by-user screen on the Team plan. To see usage by member you export it, and there are two exports. The Claude Code export is always there. The "),
        text("spend report", true),
        text(" only appears when your organization has extra usage turned on:"),
      ],
    },
    {
      type: "list",
      items: [
        [text("Open "), text("Analytics", true), text(" and scroll to "), text("How much is Claude costing?", true)],
        [text("Click "), text("Export spend report", true), text(".")],
        [text("Pick month to date, last month, last 90 days, or a custom range. Custom ranges go back 90 days.")],
        [text("Click "), text("Download", true), text(".")],
      ],
    },
    {
      type: "paragraph",
      content: [
        text("Each row is one member’s use of one model: email, product, model, requests, prompt and completion tokens, and spend. This is the only place the Team admin shows token usage per user. The data is a day behind. On seat-based Enterprise the report only counts usage above the seat allowance, so a heavy user who stays inside their seat looks like they used nothing."),
      ],
    },
    { type: "heading", text: "Where is Claude Code usage?" },
    {
      type: "paragraph",
      content: [
        text("Claude Code has its own page at "),
        text("claude.ai/analytics/claude-code", true),
        text(": daily active users, sessions, lines of code accepted and suggestion accept rate. Turn on GitHub analytics under "),
        text("claude.ai/admin-settings/claude-code", true),
        text(" to add pull requests and lines shipped. The leaderboard shows the top 10; "),
        text("Export all users", true),
        text(" downloads everyone as a CSV."),
      ],
    },
    { type: "heading", text: "Can admins see my Claude Code prompts?" },
    {
      type: "paragraph",
      content: [
        text("Not in Analytics. The Claude Code page shows numbers per member: lines of code accepted, sessions and, with extra usage on, tokens and spend. It has no prompt text. Two things can show more. A Primary Owner can export the organization’s conversation data from claude.ai. And if your company collects Claude Code telemetry with OpenTelemetry, prompt text is only included when an admin turns on "),
        text("OTEL_LOG_USER_PROMPTS", true),
        text(", which is off by default. Session transcripts stay on your own machine, under "),
        text("~/.claude/projects", true),
        text(", for 30 days."),
      ],
    },
    { type: "heading", text: "What doesn’t the Team plan show?" },
    {
      type: "list",
      items: [
        [text("No per-member view. ", true), text("Member analytics is for Enterprise on usage-based billing only.")],
        [text("No API. ", true), text("The Analytics API is Enterprise only.")],
        [text("No limit tracking. ", true), text("Nothing shows how close each person gets to their 5-hour or weekly limit, or how often they hit it.")],
        [text("Only the Claude organization. ", true), text("Personal Claude accounts and API keys outside the org don’t show up.")],
      ],
    },
    { type: "heading", text: "Not an admin? See your own usage" },
    {
      type: "paragraph",
      content: [
        text("Analytics is for Owners only, but everyone can see their own limits. Open "),
        text("Settings → Usage", true),
        text(" on claude.ai, or run "),
        text("/usage", true),
        text(" in Claude Code, for your session and weekly limits and when each resets. For tokens and cost by day, run "),
        text("npx usejunction@latest", true),
        text(". Out of usage before the reset? Usage credits keep you going at API rates."),
      ],
    },
    { type: "heading", text: "On the Claude for Startups program?" },
    {
      type: "paragraph",
      content: [
        text("The October 2026 cohort got a free year of Claude Team with up to five Premium seats. When the year ends you’ll pick Standard or Premium for each person, so start tracking limit use now. The month before renewal is too late to learn who your heavy users are."),
      ],
    },
  ],
};
