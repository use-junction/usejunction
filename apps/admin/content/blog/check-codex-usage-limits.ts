import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "check-codex-usage-limits";

// "codex usage" and "codex limit" are about 55k–85k searches a month, and "codex token usage" rose 600% this year
// (reports/search-demand-google-trends-2026-12-11.md). Facts checked on 2026-12-11 against help.openai.com
// articles 11369540 (Codex with a ChatGPT plan), 20001516 (managing usage in Work and Codex) and 12642688 (credits),
// and learn.chatgpt.com/docs/enterprise/analytics-api. OpenAI's per-plan message estimates change often and
// disagree between pages, so this post points at the usage screens rather than quoting them.
const images = {
  codex: shot(
    slug,
    "codex",
    "UseJunction's ChatGPT / Codex page for Northwind Labs: what the team pays, usage at API prices, each person's weekly Codex limit and when it resets, and tokens and cost by model",
    752,
    573,
  ),
  cli: shot(
    "claude-usage-tracker",
    "cli",
    "Terminal output of npx usejunction: tokens and estimated cost per day for Claude Code, Cursor and Codex on one machine, by model, with a total for the last 30 days",
    752,
    474,
  ),
};

export const CHECK_CODEX_USAGE_LIMITS_POST: BlogPost = {
  slug,
  path: "/guides/check-codex-usage-limits",
  title: "How to Check Codex Usage and Limits: Your Allowance, Reset Times and Token Spend",
  seoTitle: "How to Check Codex Usage, Limits and Token Spend",
  description:
    "Where to check your Codex usage and limits on a ChatGPT plan, when the 5-hour and weekly windows reset, what happens at the limit, and how a team sees it all.",
  answer:
    "To check your Codex usage on a ChatGPT plan, open Settings → Usage in ChatGPT or the Codex usage page: it shows your remaining allowance, when each limit resets and your credit balance. In the Codex CLI, /status shows the session’s model and token usage. Codex limits run over a five-hour window and a weekly window, and you need allowance left in both to continue. At the limit, Plus and Pro users can add credits. With an API key, Codex is billed at API rates instead and doesn’t use your plan’s allowance. Workspace admins see aggregate usage, not each person’s limits.",
  takeaways: [
    "Settings → Usage in ChatGPT shows your remaining Codex allowance, reset times and credit balance.",
    "In the Codex CLI, /status shows the session’s model and token usage.",
    "Limits run over a five-hour window and a weekly window, and you need allowance left in both.",
    "At the limit, Plus and Pro users can add credits. Purchased credits expire after 12 months.",
    "With an API key, Codex is billed at API rates and doesn’t touch your ChatGPT allowance.",
  ],
  primaryKeyword: "check codex usage",
  secondaryKeywords: [
    "codex usage",
    "codex usage limit",
    "codex limit",
    "codex token usage",
    "codex usage dashboard",
    "codex weekly limit reset",
    "codex rate limit",
    "how to see codex usage",
  ],
  topics: ["Codex", "ChatGPT", "Usage limits"],
  publishedAt: "2026-12-11",
  updatedAt: "2026-12-11",
  readingMinutes: 3,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.codex,
  socialImage: socialImage(slug, "How to check Codex usage and limits: your allowance, reset times and token spend"),
  card: cardImage(slug, "Each person’s weekly Codex limit and what the team pays"),
  relatedPaths: [
    "/blog/codexbar-for-teams",
    "/guides/claude-usage-tracker",
    "/guides/see-plan-usage-and-waste",
    "/for/codex",
  ],
  steps: {
    title: "How to check your Codex usage",
    items: [
      {
        id: "in-chatgpt",
        title: "In ChatGPT",
        body: [text("Settings", true), text(" → "), text("Usage", true), text(". Remaining allowance, when each limit resets, and your credit balance.")],
      },
      {
        id: "in-the-cli",
        title: "In the Codex CLI",
        body: [text("Run "), text("/status", true), text(". The model and the session’s token usage.")],
      },
      {
        id: "in-the-app",
        title: "In the Codex app",
        body: [text("Settings", true), text(" → "), text("Usage & billing", true), text(" → "), text("Analytics", true), text(". Credits over time, usage by model and your top chats.")],
      },
      {
        id: "tokens-by-day",
        title: "Tokens and cost by day",
        body: [text("Run "), text("npx usejunction daily --tool codex", true), text(". Tokens and estimated cost per day and model, from your machine.")],
        image: images.cli,
      },
    ],
  },
  conversion: {
    gap: {
      title: "Admins see totals, not who’s at a limit.",
      body: [
        text("ChatGPT Business and Enterprise admins get workspace analytics: usage by category, credits and active users. None of it shows which person is at 90% of their weekly Codex limit. UseJunction does, next to what each seat costs."),
      ],
      image: images.codex,
    },
    team: signUp("See my team’s Codex limits"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See every developer’s Codex limit in one place.",
    primary: { label: "See my team’s Codex limits", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "When do Codex limits reset?" },
    {
      type: "table",
      caption: "Codex usage windows on a ChatGPT plan",
      captionHidden: true,
      columns: ["Window", "When it starts", "When it resets"],
      rows: [
        ["5-hour", "With your first message after the last window ended", "Five hours later"],
        ["Weekly", "Your weekly usage period", "Once a week; Settings → Usage shows when"],
      ],
    },
    {
      type: "paragraph",
      content: [
        text("Where both apply, you need allowance left in both to keep going. The allowance isn’t a fixed number of messages: bigger models, higher reasoning effort and fast mode use it up faster. OpenAI says Pro plans currently have no five-hour limit in Work and Codex."),
      ],
    },
    { type: "heading", text: "Where each Codex number lives" },
    {
      type: "table",
      caption: "Where to check Codex usage, limits and token spend",
      captionHidden: true,
      columns: ["Where", "Shows", "Who"],
      rows: [
        ["ChatGPT Settings → Usage", "Remaining allowance, reset times, credit balance", "You"],
        ["Codex CLI /status", "Model and token usage for the session", "You"],
        ["Codex app → Usage & billing → Analytics", "Credits over time, usage by model, top chats", "You, on that device"],
        ["Admin console → Analytics", "Workspace usage and credits by category", "Business and Enterprise admins"],
        ["Daily Usage Analytics API", "Daily workspace totals for ChatGPT, Codex and Work", "Enterprise admins"],
        ["UseJunction", "Each person’s Codex limits, tokens and cost", "The whole team"],
      ],
    },
    { type: "heading", text: "What happens at the Codex limit?" },
    {
      type: "list",
      items: [
        [text("The current turn can finish. ", true), text("Codex can keep working on the turn you’re in, subject to fair use.")],
        [text("Add credits. ", true), text("On Plus and Pro you’ll see an option to buy credits in Settings → Usage. Purchased credits expire 12 months after purchase.")],
        [text("Or wait. ", true), text("The five-hour window restarts with your next message after it ends; the weekly one resets on its own schedule.")],
        [text("Use an API key. ", true), text("API-key sessions are billed at API rates and don’t use your ChatGPT allowance.")],
      ],
    },
    { type: "heading", text: "How do I see Codex token usage?" },
    {
      type: "paragraph",
      content: [
        text("For the session you’re in, "),
        text("/status", true),
        text(" in the Codex CLI. For every day, "),
        text("npx usejunction daily --tool codex", true),
        text(" reads the logs Codex writes on your machine and shows input, output and cached tokens per day with an estimated API cost. Nothing is uploaded."),
      ],
    },
  ],
  faq: [
    {
      question: "How do I check how much Codex usage I have left?",
      answer: "Open Settings → Usage in ChatGPT. It shows your remaining Codex allowance, when each limit resets and your credit balance.",
    },
    {
      question: "Does Codex have a weekly limit?",
      answer:
        "Yes. Codex limits can apply over a five-hour window and a weekly window, and you need allowance left in both. Settings → Usage shows when each resets.",
    },
    {
      question: "Does using Codex with an API key count against my ChatGPT plan?",
      answer: "No. API-key sessions are billed separately at API rates and don’t use your plan’s Codex allowance.",
    },
    {
      question: "Can a ChatGPT Business admin see each person’s Codex usage?",
      answer:
        "Not their limits. Admins see workspace analytics, and Enterprise has an analytics API with daily workspace totals and a Compliance API that includes Codex usage. None shows how close each person is to a limit.",
    },
  ],
};
