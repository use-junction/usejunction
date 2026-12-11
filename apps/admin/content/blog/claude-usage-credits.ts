import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "claude-usage-credits";

// "usage credits" is about 30k–45k searches a month, and "usage credits claude" rose 400% this year
// (reports/search-demand-google-trends-2026-12-11.md). Search Console also shows the out-of-credits message.
// Facts checked on 2026-12-11 against support.claude.com articles 12429409 (paid plans) and 12005970 (Team),
// and code.claude.com/docs/en/costs.
const images = {
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction's Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const CLAUDE_USAGE_CREDITS_POST: BlogPost = {
  slug,
  path: "/guides/claude-usage-credits",
  title: "Claude Usage Credits, Explained: What They Cost, How to Turn Them On, and What to Do When They Run Out",
  seoTitle: "Claude Usage Credits and Extra Usage, Explained",
  description:
    "Claude usage credits let you keep working past your limit, billed at API rates. How to turn them on for yourself or a Team, set a cap, and fix running out.",
  answer:
    "Claude usage credits, also called extra usage, let you keep using Claude after you reach your session or weekly limit. They’re billed at standard API rates. On Pro, Max or Ultra you turn them on in Settings → Usage, add a payment method, set a monthly cap and buy credits. On a Team plan an Owner turns them on in Organization settings → Usage and sets a monthly spend limit for the organization. When credits or a spend limit run out, usage pauses until the end of the month or until someone raises the limit. Credits bought on or after December 7, 2026 expire after 12 months.",
  takeaways: [
    "Usage credits keep you working past your session or weekly limit, billed at standard API rates.",
    "On Pro, Max and Ultra: Settings → Usage, turn on usage credits, set a monthly cap, then buy credits.",
    "On Team: an Owner turns them on in Organization settings → Usage and sets one monthly spend limit for the organization.",
    "When credits or a spend limit run out, usage pauses until the end of the month or until the limit is raised.",
    "Credits bought on or after December 7, 2026 expire 12 months after purchase and aren’t refundable.",
  ],
  primaryKeyword: "claude usage credits",
  secondaryKeywords: [
    "usage credits claude",
    "claude extra usage",
    "claude usage credits team",
    "your org is out of usage credits",
    "claude out of usage credits",
    "claude buy usage credits",
    "claude extra usage price",
    "claude spend limit",
  ],
  topics: ["Claude", "Claude Team", "Usage limits", "AI spend"],
  publishedAt: "2026-12-11",
  updatedAt: "2026-12-11",
  readingMinutes: 3,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.limits,
  socialImage: socialImage(slug, "Claude usage credits: what they cost, how to turn them on, and what to do when they run out"),
  card: cardImage(slug, "What a Claude team pays against usage at API prices"),
  relatedPaths: [
    "/guides/claude-usage-tracker",
    "/guides/when-does-claude-usage-reset",
    "/guides/claude-team-usage-limits",
    "/guides/claude-premium-vs-standard-seat",
  ],
  steps: {
    title: "How to turn on Claude usage credits",
    items: [
      {
        id: "for-yourself",
        title: "For yourself (Pro, Max, Ultra)",
        body: [text("Settings", true), text(" → "), text("Usage", true), text(" → turn on "), text("Usage credits", true), text(" and add a payment method.")],
      },
      {
        id: "set-a-cap",
        title: "Set a monthly cap",
        body: [text("Adjust limit", true), text(", then "), text("Buy usage credits", true), text(". Auto-reload is on the web only.")],
      },
      {
        id: "for-a-team",
        title: "For a Team (Owners)",
        body: [text("Organization settings", true), text(" → "), text("Usage", true), text(" → "), text("Turn on usage credits", true), text(". Set a monthly spend limit for the organization.")],
      },
      {
        id: "as-a-member",
        title: "As a member without billing access",
        body: [text("Run "), text("/usage-credits", true), text(" in Claude Code. It sends a request to your organization’s admins.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "Credits tell you what was spent, not who keeps running out.",
      body: [
        text("If the same two people burn credits every month, a Premium seat may be cheaper. Claude’s spend report shows spend per person a day later. UseJunction shows each person’s weekly and 5-hour limit use as it happens, so you see who’s about to need credits."),
      ],
      image: images.limits,
    },
    team: signUp("See who’s near a limit"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See who’s about to run out, before the credits do.",
    primary: { label: "See who’s near a limit", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "What happens when usage credits run out?" },
    {
      type: "table",
      caption: "Messages you may see when Claude usage credits or spend limits run out, and the fix",
      captionHidden: true,
      columns: ["What you see", "What it means", "Fix"],
      rows: [
        ["Usage credits ran out before the response was finished", "Your credit balance hit zero mid-reply", "Buy credits, or wait for your limit to reset"],
        ["You’ve hit your individual spend limit", "An admin capped your personal spend", "Ask an admin to raise it in Organization settings → Usage"],
        ["You’ve hit your org’s monthly spend limit", "The whole organization hit its monthly cap", "An Owner raises the limit, or wait for next month"],
        ["Your org is out of usage credits, and the admin was told", "The organization’s prepaid credits are used up", "An Owner buys more credits or raises the limit"],
      ],
    },
    {
      type: "paragraph",
      content: [
        text("When a Team’s cap is hit, usage credits pause until the end of the month or until an Owner changes the limit. Your normal session and weekly allowance still resets on schedule, every five hours and once a week."),
      ],
    },
    { type: "heading", text: "How much do Claude usage credits cost?" },
    {
      type: "paragraph",
      content: [
        text("They’re billed at standard API rates for the model you use, so a long Claude Code session on the largest model costs far more than chat. Current per-model rates are on Anthropic’s API pricing page. Credits bought on or after December 7, 2026 expire 12 months after purchase and aren’t refundable."),
      ],
    },
    { type: "heading", text: "Usage credits on each plan" },
    {
      type: "table",
      caption: "How usage credits work on each Claude plan",
      captionHidden: true,
      columns: ["Plan", "Who turns them on", "Cap"],
      rows: [
        ["Pro, Max, Ultra", "You, in Settings → Usage", "Your own monthly limit"],
        ["Team", "Owners, in Organization settings → Usage", "One monthly limit for the organization; per-person limits where the page shows them"],
        ["Enterprise", "Admins approve member requests", "Set by admins"],
      ],
    },
    { type: "heading", text: "Credits or a Premium seat?" },
    {
      type: "paragraph",
      content: [
        text("On a Team plan, a Premium seat costs $100 a month more than Standard on monthly billing. If one person’s credit spend is above that most months, the seat is cheaper and they wait less."),
      ],
    },
  ],
  faq: [
    {
      question: "Are Claude usage credits the same as extra usage?",
      answer:
        "Yes. Anthropic’s help center uses both names for the same thing: paying at API rates to keep using Claude after you reach a limit.",
    },
    {
      question: "What does “your org is out of usage credits” mean?",
      answer:
        "Your organization’s prepaid usage credits, or its monthly spend limit, are used up, and your own limit is already reached. Only an Owner can buy more or raise the limit. Until then you wait for your session or weekly limit to reset.",
    },
    {
      question: "Do unused Claude usage credits expire?",
      answer: "Credits bought on or after December 7, 2026 expire 12 months after the purchase date. They aren’t refundable.",
    },
    {
      question: "Can I see who on my team used the credits?",
      answer:
        "Yes, a day later. Team Owners can export the spend report from Analytics, with spend per person and per model. It doesn’t show how close anyone is to a limit.",
    },
  ],
};
