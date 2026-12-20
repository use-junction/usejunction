import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "see-my-teams-ai-spend";

const images = {
  cost: shot(slug, "cost", "UseJunction Cost page for Northwind Labs: this month's AI coding spend by tool, split into seats and usage, with idle seats marked", 752, 573),
};

export const SEE_MY_TEAMS_AI_SPEND_POST: BlogPost = {
  slug,
  path: "/blog/see-my-teams-ai-spend",
  title: "How to See Your Team’s AI Spend: Cursor, Claude Code, Codex, and Copilot in One View",
  // No seoTitle: this page gets search traffic with its live title and description, so both stay (tests/seo-live-pages.test.ts).
  description:
    "AI coding costs are spread across seats, usage-based plans, and personal accounts. Here is how to see what your team spends, who it goes to, and what is being wasted.",
  answer:
    "To see your team’s AI spend, list every AI coding tool you pay for, split each bill into seat charges and usage charges, and match every line to a person and their actual use. You can do it in a spreadsheet, but it’s stale by next month and misses anyone on a personal plan. UseJunction keeps the same view up to date from each developer’s laptop: spend by tool, person and model, with idle seats marked.",
  takeaways: [
    "No single invoice shows AI coding spend: it’s split across seats, usage charges and personal accounts.",
    "Split each bill into seats and usage before comparing anything.",
    "Match spend to people and their real use, and mark anyone you can’t see.",
  ],
  primaryKeyword: "see my team's AI spend",
  secondaryKeywords: [
    "see team AI coding spend",
    "how to track AI coding spend",
    "AI coding cost per developer",
    "AI spend visibility for engineering teams",
    "Cursor and Claude Code cost for teams",
    "AI coding tool cost monitoring",
    "AI spend dashboard",
  ],
  topics: ["AI spend", "Cursor", "Claude Code", "Codex", "Copilot"],
  publishedAt: "2026-10-03",
  updatedAt: "2026-12-01",
  readingMinutes: 4,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.cost,
  socialImage: socialImage(slug, "How to see your team's AI spend across Cursor, Claude Code, Codex and Copilot"),
  card: cardImage(slug, "AI coding spend by tool, seats and usage"),
  relatedPaths: [
    "/guides/see-plan-usage-and-waste",
    "/guides/personal-vs-company-api-keys",
    "/solutions/ai-coding-spend-management",
    "/guides/copilot-ai-credits",
    "/blog/grok-build-vs-claude-code-vs-codex-pricing",
  ],
  steps: {
    // The live post's question heading; it ranks with it.
    title: "How do you see your team’s AI spend by hand?",
    items: [
      {
        id: "list-tools",
        title: "List every tool",
        body: [text("Every invoice, plus card statements for personal plans that get expensed back.")],
      },
      {
        id: "split",
        title: "Split seats from usage",
        body: [text("Seats are flat. Usage charges move with agent runs. Keep them in separate columns.")],
      },
      {
        id: "per-person",
        title: "Put a name on every line",
        body: [text("One row per person per tool: cost, and when they last used it. Anyone you can’t find goes in its own column.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "The sheet is out of date next month.",
      body: [text("And it still misses personal plans. UseJunction keeps it current: spend by tool, person and model, with idle seats marked.")],
      image: images.cost,
    },
    team: signUp("See my team’s spend"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See every AI coding bill, per person.",
    primary: { label: "See my team’s spend", href: siteConfig.signupUrl },
  },
  // Below the decision table: the sections the live post has ranked with since October, same questions as headings.
  blocks: [
    { type: "heading", text: "What should you do once you can see it?" },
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
      ],
    },
    { type: "heading", text: "How do you see your team’s AI coding spend?" },
    {
      type: "paragraph",
      content: [
        text("Team AI coding spend is every seat and usage charge for Cursor, Claude Code, Codex and Copilot, matched to the person it paid for. No vendor shows it in one place, so you either build that sheet by hand each month or run an agent on each laptop that reports usage to one dashboard. Either way you need three numbers per person per tool: seat cost, usage cost, and when they last used it."),
      ],
    },
    { type: "heading", text: "Why is AI coding spend so hard to see?" },
    {
      type: "list",
      items: [
        [text("Every vendor bills separately. ", true), text("There is no combined invoice, and each dashboard shows only its own product.")],
        [text("Seats and usage are mixed. ", true), text("Some tools charge a flat seat price, some charge per token or request, and many do both.")],
        [text("Admin APIs are uneven. ", true), text("Team-wide usage data is often limited to higher plans.")],
        [text("Personal accounts are invisible. ", true), text("A developer on their own Claude or ChatGPT plan never shows up on a company invoice.")],
        [text("Agent workflows change the math. ", true), text("A long agent run can cost far more than autocomplete, and a seat price hides that until the bill arrives.")],
      ],
    },
    { type: "heading", text: "What should you measure?" },
    {
      type: "list",
      items: [
        [text("Total spend by tool. ", true), text("Seats plus usage charges, per month, for every product.")],
        [text("Spend by developer and team. ", true), text("Where the money concentrates, and whether that matches where the work is.")],
        [text("Seat utilization. ", true), text("Paid seats compared to seats with real activity this billing cycle.")],
        [text("Coverage. ", true), text("How many developers you can actually see. Missing data looks exactly like zero usage.")],
      ],
    },
    { type: "heading", text: "How do you see AI spend across every tool automatically?" },
    {
      type: "paragraph",
      content: [
        text("A small agent on each developer’s macOS or Windows laptop reports usage signals, and a dashboard rolls them up by tool, developer, team and model, with plan cycles and idle seats alongside. It reads usage signals only: no prompts, source code, keystrokes, screenshots or traffic interception."),
      ],
    },
  ],
  // The six questions on the live post, same order and wording.
  faq: [
    {
      question: "How do I see how much my team spends on AI coding tools?",
      answer:
        "Add up seats and usage-based charges for every tool you pay for, then match them to per-developer usage. Doing this by hand across Cursor, Claude Code, Codex, and Copilot is slow, so teams use a tool such as UseJunction that gathers usage from each developer’s machine into one dashboard.",
    },
    {
      question: "Why is there no single place to see AI spend?",
      answer:
        "Each vendor bills separately and shows its own dashboard. Some admin APIs are enterprise-only, and developers on personal accounts do not appear on company invoices at all.",
    },
    {
      question: "What is the difference between seat cost and usage cost?",
      answer:
        "Seat cost is a fixed price per person per month, whether or not they use the tool. Usage cost varies with tokens, requests, or agent runs. Seats waste money when idle, and usage charges surprise you when agents run heavily.",
    },
    {
      question: "Can I see AI spend per developer without reading their code?",
      answer:
        "Yes. Cost and usage signals such as tool, model, tokens, and plan state are enough. UseJunction does not read prompts or source code, and does not log keystrokes or capture screens.",
    },
    {
      question: "How do I find wasted AI coding seats?",
      answer:
        "Compare purchased seats to active usage in each billing cycle. Seats with no activity on enrolled devices, and paid seats with no enrolled device, are the two waste signals to check before renewal.",
    },
    {
      question: "Can I self-host an AI spend dashboard?",
      answer:
        "Yes. UseJunction is open source and self-hostable under the UseJunction Community License, or you can use the managed version at usejunction.dev.",
    },
  ],
};
