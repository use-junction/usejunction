import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "claude-premium-vs-standard-seat";

const images = {
  menu: shot(
    "check-claude-team-usage",
    "menu-analytics",
    "The Claude account menu opened from the initials in the bottom-left corner, with Analytics outlined between Organization settings and Language",
    272,
    408,
  ),
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction's Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const CLAUDE_PREMIUM_VS_STANDARD_SEAT_POST: BlogPost = {
  slug,
  path: "/guides/claude-premium-vs-standard-seat",
  title: "Claude Premium vs Standard Seat: Which One Each Person Needs",
  // No seoTitle: this page gets search traffic with its live title and description, so both stay (tests/seo-live-pages.test.ts).
  description:
    "How Claude Team Standard and Premium seats differ, a simple rule for who needs which, and the break-even math against buying extra usage.",
  answer:
    "A Claude Team Standard seat gives about 1.25 times the per-session usage of a Pro plan, with one weekly limit. A Premium seat gives about 6.25 times Pro per session, with a weekly limit across all models and a separate one for Sonnet. Put someone on Premium if they hit their weekly limit most weeks, or if their monthly extra usage costs more than the price gap between the two seats. Everyone else is fine on Standard. You can mix both seat types on one Team plan.",
  takeaways: [
    "Standard is about 1.25× Pro per session with one weekly limit. Premium is about 6.25× Pro, with a second weekly limit for Sonnet.",
    "Premium pays off for people who hit the weekly limit most weeks, or whose extra usage costs more than the price gap.",
    "Limits are per person, so a team of ten may only need Premium for two.",
  ],
  primaryKeyword: "claude premium vs standard seat",
  secondaryKeywords: [
    "claude premium seat",
    "claude team seat types",
    "claude premium seat usage limit",
    "claude team premium usage limits",
    "claude premium seat vs max",
    "claude team seat price",
    "claude standard vs premium seats",
    "claude team standard vs premium",
    "claude team premium seat price",
  ],
  topics: ["Claude", "Claude Team", "Seat utilization"],
  publishedAt: "2026-10-20",
  updatedAt: "2026-12-01",
  readingMinutes: 4,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.limits,
  socialImage: socialImage(slug, "Claude Premium vs Standard seat: which one each person needs"),
  card: cardImage(slug, "Each person's seat type and weekly limit use"),
  relatedPaths: [
    "/blog/change-claude-team-seat",
    "/guides/claude-team-usage-limits",
    "/blog/check-claude-team-usage",
    "/blog/claude-for-startups-team-seats",
    "/guides/claude-usage-credits",
    "/solutions/ai-coding-seat-utilization",
    "/blog/grok-build-vs-claude-code-vs-codex-pricing",
  ],
  steps: {
    // The live guide's how-to heading; it ranks with it.
    title: "Decide Premium or Standard for each person",
    items: [
      {
        id: "find-the-gap",
        title: "Find the price gap",
        body: [text("Premium is "), text("$125", true), text(" a month and Standard "), text("$25", true), text(". The $100 gap is the line. Billed annually it’s $80.")],
      },
      {
        id: "open-analytics",
        title: "Open Analytics",
        body: [text("Click "), text("your initials", true), text(", then "), text("Analytics", true), text(". Owners only.")],
        image: images.menu,
      },
      {
        id: "export-spend",
        title: "Export the spend report",
        body: [text("How much is Claude costing?", true), text(" → "), text("Export spend report", true), text(". Each person’s extra usage, up to 90 days.")],
      },
      {
        id: "compare",
        title: "Compare each person to the gap",
        body: [text("Over the gap most months: "), text("Premium", true), text(". Under it: "), text("Standard", true), text(", and let extra usage cover the odd big week.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "The spend report only shows people who paid to keep going.",
      body: [text("It misses whoever hits the weekly limit and waits. In UseJunction every person’s weekly and 5-hour use sits next to their seat type.")],
      image: images.limits,
    },
    team: signUp("See who needs Premium"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See who needs Premium.",
    primary: { label: "See who needs Premium", href: siteConfig.signupUrl },
  },
  // Below the decision tables: the sections the live guide has ranked with since October, same questions as headings.
  blocks: [
    { type: "heading", text: "Premium vs Standard at a glance" },
    {
      type: "table",
      caption: "How Claude Team Standard and Premium seats differ",
      captionHidden: true,
      columns: ["", "Standard", "Premium"],
      rows: [
        ["Price per person, billed monthly", "$25", "$125"],
        ["Price per person, billed annually", "$20 a month", "$100 a month"],
        ["Usage per session", "About 1.25× Pro", "About 6.25× Pro"],
        ["Weekly limits", "One, across all models", "One across all models, plus one for Sonnet"],
        ["Shared with the team", "No, per person", "No, per person"],
        ["Good fit", "Rarely past half the weekly limit", "Hits the weekly limit most weeks"],
      ],
    },
    { type: "heading", text: "Which seat, by what you see" },
    {
      type: "table",
      caption: "Which seat to give someone, by how they use Claude",
      captionHidden: true,
      columns: ["What you see", "Seat"],
      rows: [
        ["Hits the weekly limit most weeks", "Premium"],
        ["Extra usage over $100 a month", "Premium"],
        ["Hits the 5-hour limit, not the weekly one", "Standard"],
        ["One heavy week from a launch", "Standard. Wait a few weeks."],
      ],
    },
    { type: "heading", text: "What’s the difference between the two seats?" },
    {
      type: "paragraph",
      content: [
        text("Both seats are on the same Team plan and you can mix them. The difference is how much each person can use before they hit a limit. Standard gives roughly 1.25 times the usage of an individual Pro plan per session, and one weekly limit across all models. Premium gives roughly 6.25 times Pro per session, plus two weekly limits: one across all models and one for Sonnet only. Limits are per person, so one heavy user hitting their cap doesn’t eat into anyone else’s."),
      ],
    },
    { type: "heading", text: "Who needs a Premium seat?" },
    {
      type: "list",
      items: [
        [text("Someone who hits their weekly limit most weeks. ", true), text("Waiting for a reset costs more in lost hours than the seat does.")],
        [text("Someone whose extra usage costs more than the price gap. ", true), text("At that point Premium is simply the cheaper option.")],
        [text("People who run Claude Code most of the day, ", true), text("especially long agent sessions, usually end up in one of those two groups. Check their numbers first.")],
      ],
    },
    { type: "heading", text: "Who is fine on Standard?" },
    {
      type: "list",
      items: [
        [text("Anyone who rarely gets past half their weekly allowance. ", true), text("That’s most people who use Claude for writing, research and the occasional coding question.")],
        [text("Someone who hits the 5-hour limit a few times a week but never the weekly one. ", true), text("Their usage comes in bursts. A bigger weekly allowance won’t help much, and the session resets within hours.")],
      ],
    },
    { type: "heading", text: "How do I work out the break-even?" },
    {
      type: "paragraph",
      content: [
        text("Take the monthly price of a Premium seat and subtract the Standard price. On monthly billing that is $125 minus $25, so the gap is $100 a month per person. That gap is your threshold. Then look at what the person spent on extra usage in each of the last two or three months, in the spend report under "),
        text("Analytics → How much is Claude costing?", true),
        text(" If they’re regularly over the threshold, move them to Premium. If they’re under it, keep them on Standard and let extra usage cover the odd big week. One busy week from a launch or a migration isn’t a pattern."),
      ],
    },
    { type: "heading", text: "How much does a Claude Premium seat cost?" },
    {
      type: "paragraph",
      content: [
        text("A Premium seat is $125 per person a month on monthly billing, or $100 a month billed annually. A Standard seat is $25, or $20 billed annually. These are US prices before tax. Adding one Premium seat in the Claude admin shows a cost change of +$125.00."),
      ],
    },
    { type: "heading", text: "How do I move someone from Standard to Premium?" },
    {
      type: "paragraph",
      content: [
        text("Open "),
        text("Organization settings → Members", true),
        text(" and choose "),
        text("Premium seat", true),
        text(" in the person’s Seat type dropdown. If no Premium seat is free, an Owner buys one under "),
        text("Organization and access → Manage → Add or change seats", true),
        text(". The upgrade is charged right away, prorated. Moving someone back to Standard only takes effect at your next renewal."),
      ],
    },
    { type: "heading", text: "How do I know who keeps hitting limits?" },
    {
      type: "paragraph",
      content: [
        text("Each person sees their own limits in "),
        text("Settings → Usage", true),
        text(" on claude.ai, or with "),
        text("/usage", true),
        text(" in Claude Code. As an admin, Claude’s Team admin doesn’t show how close each member gets to their limits. UseJunction reads each person’s seat type and 5-hour and weekly limit use from their machine and shows the whole team in one table."),
      ],
    },
  ],
  // The four questions on the live guide, same order.
  faq: [
    {
      question: "Can I mix Standard and Premium seats on one Claude Team plan?",
      answer: "Yes. Anthropic lets you assign Premium to the people who need more usage and keep everyone else on Standard.",
    },
    {
      question: "Are Claude Team usage limits shared across the team?",
      answer: "No. Each member has their own limits. One person hitting theirs doesn’t affect anyone else.",
    },
    {
      question: "Is a Premium seat the same as a Max plan?",
      answer:
        "They’re close in usage, but Premium sits inside your Team organization, so you get admin controls, shared billing, and analytics. Max is an individual plan billed to one person.",
    },
    {
      question: "When do weekly limits reset?",
      answer: "At a fixed time each week assigned to the account. Each person can see their next reset in Settings > Usage.",
    },
  ],
};
