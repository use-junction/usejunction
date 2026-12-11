import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "track-ai-team-spend";

const images = {
  cost: shot(slug, "cost", "UseJunction Cost page for Northwind Labs: this month's AI coding spend by tool, split into seats and usage, with idle seats marked", 752, 573),
};

/**
 * Replaces /blog/see-my-teams-ai-spend, which Google never showed in three months (Search Console, Sept–Dec 2026).
 * The old URL redirects here (content/resources.ts). Built for "how to track AI team spend": the verb people search with,
 * all three kinds of AI spend, and the per-person report each vendor already has.
 *
 * Vendor facts checked on their own docs on 2026-12-11: Cursor Admin API /teams/spend (current billing cycle),
 * Copilot AI credits (replaced premium requests on 2026-06-01, pooled per org), Anthropic's Admin API cost report,
 * OpenAI's usage dashboard filters.
 * Claude Team's spend report: content/aeo/facts.ts (checked 2026-12-01).
 * What UseJunction covers: the machine agent, plus the admin-key connectors in Settings → Integrations
 * (lib/integrations/adapters.ts: Cursor, GitHub Copilot, OpenAI API, Anthropic API).
 */
export const TRACK_AI_TEAM_SPEND_POST: BlogPost = {
  slug,
  path: "/guides/track-ai-team-spend",
  title: "How to Track Your Team’s AI Spend: Seats, API Keys and Coding Tools",
  seoTitle: "How to Track Your Team’s AI Spend: Seats, APIs, Coding Tools",
  description:
    "Track your team’s AI spend by person and team: list every bill, split seats from usage, pull each vendor’s per-person report, and set a budget per team.",
  answer:
    "To track your team’s AI spend, list every AI bill (seats, API keys and personal plans), split flat seat charges from usage charges, pull each vendor’s per-person report for the same dates, and map every person to a team with a monthly budget. A spreadsheet works for one month. UseJunction keeps it current: coding tools from each developer’s laptop, and OpenAI and Anthropic API spend from a read-only admin key.",
  takeaways: [
    "AI team spend comes in three kinds: seats, API keys, and coding tools that charge for usage on top of a seat.",
    "Track seat charges and usage charges in separate columns, or the totals mislead.",
    "Every major vendor has a per-person report; none of them shows the other vendors.",
    "A budget per team only works if you check it weekly, not at renewal.",
  ],
  primaryKeyword: "how to track AI team spend",
  secondaryKeywords: [
    "track AI spend by team",
    "track AI coding spend per developer",
    "AI spend tracking for engineering teams",
    "see team AI coding spend",
    "AI budget per team",
    "track Cursor and Claude Code spend",
  ],
  topics: ["AI spend", "Claude", "Cursor", "Copilot", "Codex"],
  publishedAt: "2026-12-11",
  updatedAt: "2026-12-11",
  readingMinutes: 5,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.cost,
  socialImage: socialImage(slug, "How to track your team's AI spend across seats, API keys and coding tools"),
  card: cardImage(slug, "AI coding spend by tool, seats and usage"),
  relatedPaths: [
    "/blog/check-claude-team-usage",
    "/guides/see-plan-usage-and-waste",
    "/guides/personal-vs-company-api-keys",
    "/solutions/ai-coding-spend-management",
  ],
  steps: {
    title: "How do you track your team’s AI spend?",
    items: [
      {
        id: "list-bills",
        title: "List every AI bill",
        body: [text("Seats (Claude, ChatGPT, Cursor, Copilot), API keys (Anthropic, OpenAI), and personal plans that get expensed back. One row per bill.")],
      },
      {
        id: "split",
        title: "Split seats from usage",
        body: [text("Seats are a flat price per person. Usage moves with tokens and agent runs. Keep them in separate columns.")],
      },
      {
        id: "per-person",
        title: "Pull each vendor’s per-person report",
        body: [text("Export the same dates from each vendor (table below), and put a name on every line. Anyone you can’t match gets their own row.")],
      },
      {
        id: "teams",
        title: "Map people to teams and set budgets",
        body: [text("Join each person to a team from your directory. Give each team a monthly number and check it every week.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "Five exports, five formats, and the personal plans still missing.",
      body: [
        text("UseJunction tracks it for you: spend by tool, person, team and model across Claude Code, Cursor, Codex and Copilot, plus OpenAI and Anthropic API spend from a read-only admin key, with idle seats marked."),
      ],
      image: images.cost,
    },
    team: signUp("Track my team’s AI spend"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Track every AI coding bill, per person.",
    primary: { label: "Track my team’s AI spend", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "Where each vendor shows spend per person" },
    {
      type: "table",
      caption: "Where each vendor shows spend per person, and what it leaves out",
      captionHidden: true,
      columns: ["Bill", "Per-person spend", "What it leaves out"],
      rows: [
        ["Claude Team or Enterprise", "Analytics, spend report per member", "Team has no analytics API, and no limit use next to spend"],
        ["Anthropic API", "Console usage and cost; Admin API cost report by workspace", "Per key or workspace, not per person, unless each person has a key"],
        ["Cursor Teams", "Admin dashboard; the Admin API returns each member’s spend", "Current billing cycle only; keep your own history"],
        ["GitHub Copilot", "Billing and licensing, Usage: AI credits used, with a downloadable usage report", "Included credits are pooled across the org, so each person’s share is an estimate"],
        ["OpenAI API", "Usage dashboard filtered by project, key or user", "Codex used through a ChatGPT seat bills with the seat, not here"],
        ["Personal plans", "Card statements and expense claims", "Nothing ties them to usage, or to the work"],
      ],
    },
    { type: "heading", text: "What should you do once you’re tracking it?" },
    {
      type: "table",
      caption: "What to do about each spend finding",
      captionHidden: true,
      columns: ["What you see", "Do"],
      rows: [
        ["A seat with no use in 30 days", "Reclaim it before the renewal date"],
        ["Someone at the limit every week", "Move them to a bigger plan"],
        ["Someone never past half their plan", "Move them to a smaller one"],
        ["A personal plan used for work", "Bring them onto the company plan"],
        ["One team far over its budget", "Look at which tool and model, before cutting seats"],
      ],
    },
    { type: "heading", text: "What counts as AI team spend?" },
    {
      type: "list",
      items: [
        [text("Seats. ", true), text("A flat price per person per month: Claude Team, ChatGPT Business, Cursor, Copilot. Wasted when nobody uses them.")],
        [text("API keys. ", true), text("Pay per token, billed to a workspace or project: Anthropic and OpenAI keys used by scripts, agents and your own product.")],
        [text("Usage on top of seats. ", true), text("Coding tools that charge past the plan: Cursor on-demand usage, Copilot AI credits past the included amount, extra Claude usage. This is the part that moves most from month to month.")],
      ],
    },
    { type: "heading", text: "How do you track AI spend by team?" },
    {
      type: "paragraph",
      content: [
        text("Vendors report spend per person or per key, never per team. So the team view is always a join: each person’s spend from each vendor, matched to the team your directory or HR system says they’re on. Keep the mapping in one place and update it when people move, or last month’s numbers land on the wrong team. For API keys, give each team its own workspace or project, so the key itself says whose spend it is."),
      ],
    },
    { type: "heading", text: "How do you set an AI budget per team?" },
    {
      type: "list",
      items: [
        [text("Start from what they spend now. ", true), text("Take the last full month per team, seats plus usage, and use it as a soft target.")],
        [text("Budget per developer, not per team. ", true), text("A team of 30 spends more than a team of 5. Compare spend per active developer.")],
        [text("Check weekly. ", true), text("Usage charges can double in a week of heavy agent use. A monthly review finds it after the money is gone.")],
        [text("Look before you cut. ", true), text("High spend on work that merges is fine. Spend on idle seats and abandoned work is what to cut.")],
      ],
    },
    { type: "heading", text: "Do you need an AI gateway to track spend?" },
    {
      type: "paragraph",
      content: [
        text("Only for API traffic you send yourself. A gateway or proxy sits between your code and the model provider and tags every request with a team. But most AI coding spend never passes through one: Cursor, Copilot and Claude Team seats bill straight from the vendor. For those you need the vendor’s reports, or an agent on each laptop that reads the tools’ own usage numbers."),
      ],
    },
    { type: "heading", text: "What does UseJunction track, and what doesn’t it?" },
    {
      type: "list",
      items: [
        [text("Tracks: ", true), text("seats and usage for Claude Code, Claude plans, Cursor, Codex, Copilot and other coding tools, per person, team and model, with idle seats and plan limits.")],
        [text("API keys: ", true), text("OpenAI and Anthropic usage and billed cost per project, workspace and key, from a read-only admin key you add in Settings.")],
        [text("Doesn’t track: ", true), text("other API providers, or AI used in a browser by people outside engineering.")],
        [text("Never reads: ", true), text("prompts, source code, keystrokes or screens. Usage numbers only.")],
      ],
    },
  ],
  faq: [
    {
      question: "How do I track how much my team spends on AI?",
      answer:
        "List every AI bill, split seat charges from usage charges, export each vendor’s per-person report for the same dates, and map every person to a team. Check it weekly. UseJunction keeps coding tools and OpenAI and Anthropic API spend current automatically.",
    },
    {
      question: "Can I see AI spend per developer?",
      answer:
        "Yes, vendor by vendor: Claude’s spend report and Cursor’s Admin API show it per person, and Copilot’s usage report shows credits used. To see one total per developer across tools, combine them yourself or use a tool that does.",
    },
    {
      question: "What is the difference between seat cost and usage cost?",
      answer:
        "Seat cost is a fixed price per person per month, whether or not they use the tool. Usage cost varies with tokens, requests or agent runs. Idle seats waste money; heavy agent use makes usage charges jump.",
    },
    {
      question: "Do I need a gateway or proxy to track AI spend?",
      answer:
        "Only for API calls you make yourself. Coding tools on seats, such as Cursor, Copilot and Claude Team, bill directly, so a gateway never sees that spend.",
    },
    {
      question: "Can I track AI spend without reading prompts or code?",
      answer:
        "Yes. Spend needs only the tool, the person, the model and the usage numbers. UseJunction reads those and never reads prompts, source code or keystrokes.",
    },
    {
      question: "Is there a free or open-source way to track AI coding spend?",
      answer:
        "Yes. UseJunction is open source and free for up to five seats, hosted or self-hosted. For one person, npx usejunction shows your own spend from local logs with no account.",
    },
  ],
};
