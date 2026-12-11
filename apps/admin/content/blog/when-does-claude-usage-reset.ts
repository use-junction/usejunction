import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "when-does-claude-usage-reset";

// "claude usage limit" is about 11k–17k searches a month; Ahrefs lists "claude usage reset" and
// "anthropic claude usage limits change" at over 100 a month each in the US alone.
// Facts checked on 2026-12-11 against support.claude.com articles 11145838 (Pro, Max, Ultra in Claude Code),
// 17728952 (Ultra), 12429409 (usage credits), and code.claude.com/docs/en/costs (Team and Enterprise seats).
const images = {
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction's Claude page: each person's weekly and 5-hour limit use with its own reset time, from Resets in 2h 10m to Resets Mon 8:00 AM; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const WHEN_DOES_CLAUDE_USAGE_RESET_POST: BlogPost = {
  slug,
  path: "/guides/when-does-claude-usage-reset",
  title: "When Does Claude Usage Reset? The 5-Hour and Weekly Limits on Pro, Max, Ultra and Team",
  seoTitle: "When Does Claude Usage Reset? Pro, Max and Team Limits",
  description:
    "Claude has a 5-hour session limit and a weekly limit. When each resets on Pro, Max, Ultra and Team, where to see your reset time, and what to do until then.",
  answer:
    "Claude usage resets on two clocks. The session limit resets every five hours, and the weekly limit resets once a week at a fixed time for your account. Pro, Max and Team seats have both. Verified Ultra accounts have only the weekly limit, and Max and Ultra also have a separate weekly limit for Fable. Your exact reset times are in Settings → Usage on claude.ai, or /usage in Claude Code. Until a reset you can wait, switch to a smaller model, or keep going on usage credits, billed at API rates.",
  takeaways: [
    "Two limits: a session limit that resets every five hours, and a weekly limit that resets at a fixed time each week.",
    "Verified Ultra accounts have no 5-hour limit, only the weekly one. Max and Ultra also have a separate weekly limit for Fable.",
    "Your exact reset times are in Settings → Usage, or /usage in Claude Code.",
    "On a Team, each person’s limits and reset times are their own. Nobody shares an allowance.",
    "Until a reset: wait, switch to a smaller model, or turn on usage credits.",
  ],
  primaryKeyword: "when does claude usage reset",
  secondaryKeywords: [
    "claude usage reset",
    "claude usage limit",
    "claude usage limits",
    "claude weekly limit reset",
    "claude 5 hour limit",
    "claude code usage limit",
    "anthropic claude usage limits change",
    "claude pro usage limits",
    "claude max usage limits",
  ],
  topics: ["Claude", "Claude Code", "Usage limits"],
  publishedAt: "2026-12-11",
  updatedAt: "2026-12-11",
  readingMinutes: 3,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.limits,
  socialImage: socialImage(slug, "When does Claude usage reset? The 5-hour and weekly limits"),
  card: cardImage(slug, "Each person’s weekly limit use and when it resets"),
  relatedPaths: [
    "/guides/claude-usage-tracker",
    "/guides/claude-usage-credits",
    "/guides/claude-team-usage-limits",
    "/guides/claude-premium-vs-standard-seat",
  ],
  steps: {
    title: "How to find your next Claude reset",
    items: [
      {
        id: "on-claude-ai",
        title: "On claude.ai",
        body: [text("Settings", true), text(" → "), text("Usage", true), text(". Each limit shows how much is used and when it resets.")],
      },
      {
        id: "in-claude-code",
        title: "In Claude Code",
        body: [text("Run "), text("/usage", true), text(". The same limits and reset times, in the terminal.")],
      },
      {
        id: "watch-the-window",
        title: "Watch the 5-hour window",
        body: [text("Run "), text("npx usejunction blocks --active", true), text(". The window you’re in, and the pace you’re using it at.")],
      },
      {
        id: "until-the-reset",
        title: "Until the reset",
        body: [text("Wait, switch to a smaller model, or turn on "), text("usage credits", true), text(" and keep going at API rates.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "On a team, everyone resets at a different time.",
      body: [
        text("Each person’s weekly reset is their own, so “we’re out until Monday” is rarely true for everyone. UseJunction shows each person’s 5-hour and weekly use and when it resets, in one table."),
      ],
      image: images.limits,
    },
    team: signUp("See my team’s resets"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See when everyone’s limit resets.",
    primary: { label: "See my team’s resets", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "When each Claude limit resets" },
    {
      type: "table",
      caption: "Claude usage limits and when they reset, by plan",
      captionHidden: true,
      columns: ["Plan", "5-hour session limit", "Weekly limit"],
      rows: [
        ["Pro", "Yes, resets every 5 hours", "Yes, once a week"],
        ["Max", "Yes, resets every 5 hours", "Yes, plus a separate weekly limit for Fable"],
        ["Ultra (verified)", "No", "Yes, plus a separate weekly limit for Fable"],
        ["Team (Standard or Premium seat)", "Yes, a rolling 5-hour window per person", "Yes, per person"],
      ],
    },
    {
      type: "paragraph",
      content: [
        text("Claude chat, Claude Code and Cowork draw from the same allowance, so a long Claude Code session can use up the limit you chat with too."),
      ],
    },
    { type: "heading", text: "Does Claude usage reset at midnight?" },
    {
      type: "paragraph",
      content: [
        text("No. The session limit runs on a five-hour clock, and the weekly limit resets at a fixed time set for your account, not at midnight or on the first of the month. Check the exact time in Settings → Usage."),
      ],
    },
    { type: "heading", text: "What changed in 2026" },
    {
      type: "list",
      items: [
        [text("Max 20x is now Ultra. ", true), text("It’s $200 a month for 10 times Pro’s weekly usage, and verified accounts have no 5-hour limit.")],
        [text("A separate Fable limit. ", true), text("Max and Ultra have a weekly limit just for Fable, next to the general one.")],
        [text("Wrapping up instead of stopping. ", true), text("Claude Code is rolling out a short allowance to finish the current task at the limit: once per week on Pro, at each 5-hour limit on Max.")],
        [text("Usage credits expire. ", true), text("Credits bought on or after December 7, 2026 expire after 12 months.")],
      ],
    },
    { type: "heading", text: "Hit the limit early every week?" },
    {
      type: "paragraph",
      content: [
        text("If you reach the weekly limit days before it resets, compare a bigger plan with the cost of usage credits. On a Team, compare a Premium seat. "),
        text("npx usejunction blocks", true),
        text(" shows which days and windows use the most."),
      ],
    },
  ],
  faq: [
    {
      question: "When does the Claude weekly limit reset?",
      answer: "Once a week, at a fixed time set for your account. Settings → Usage on claude.ai shows the exact day and time.",
    },
    {
      question: "How long is the Claude session limit?",
      answer: "Five hours. When the session limit resets, you get a full session allowance again, as long as you still have weekly allowance left.",
    },
    {
      question: "Do Claude Code and Claude chat share the same limit?",
      answer: "Yes. On Pro, Max, Ultra and Team seats, Claude Code, chat and Cowork all draw from the same session and weekly allowance.",
    },
    {
      question: "Can I reset my Claude limit early?",
      answer: "No. You can keep working on usage credits, billed at API rates, or move to a bigger plan or a Premium Team seat.",
    },
  ],
};
