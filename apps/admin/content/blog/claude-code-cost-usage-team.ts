import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "claude-code-cost-usage-team";

// "claude code cost" and "claude code usage" together are about 35k–50k searches a month
// (reports/search-demand-google-trends-2026-12-11.md). Facts checked on 2026-12-11 against
// code.claude.com/docs/en/costs and support.claude.com article 12883420 (Team and Enterprise analytics).
const images = {
  cost: shot(
    "see-plan-usage-and-waste",
    "cost",
    "UseJunction Cost page: seats and usage charges for each AI coding tool, with unused seats marked",
    752,
    573,
  ),
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction's Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const CLAUDE_CODE_COST_USAGE_TEAM_POST: BlogPost = {
  slug,
  path: "/guides/claude-code-cost-usage-team",
  title: "Claude Code Cost and Usage for a Team: What It Costs per Developer and How to Track It",
  seoTitle: "Claude Code Cost and Usage: How to Track It for a Team",
  description:
    "What Claude Code costs per developer, the three ways a team pays for it, and how to track cost and usage per person on Team seats, the API or a cloud provider.",
  answer:
    "Anthropic puts the average Claude Code cost at about $13 per developer per active day, or $150–250 per developer per month, with 90% of users under $30 a day. How you track it depends on how you pay. On Team or Enterprise seats, Claude Code draws on each person’s seat allowance; Owners export spend per person from Analytics, and usage credits add cost above the seat. On the Claude API, the Console’s Cost page, workspace spend limits and the Claude Code Analytics API show cost per user. Through Bedrock, Google Cloud or Microsoft Foundry, cost lives in that cloud’s billing. Each developer can run /usage for their own session.",
  takeaways: [
    "Anthropic’s average: about $13 per developer per active day, $150–250 per developer per month, 90% under $30 a day.",
    "On Team and Enterprise seats, Claude Code draws on the seat’s 5-hour and weekly allowance, shared with chat and Cowork.",
    "Team Owners export estimated spend per person and per model from Analytics, updated daily.",
    "On the API, the Console Cost page, workspace spend limits and the Claude Code Analytics API cover cost per user.",
    "Each developer sees their own session cost with /usage in Claude Code.",
  ],
  primaryKeyword: "claude code cost",
  secondaryKeywords: [
    "claude code usage",
    "claude code cost per developer",
    "claude code cost tracking",
    "track claude code costs team",
    "claude code token usage",
    "claude code pricing for teams",
    "how much does claude code cost",
    "claude code spend per user",
  ],
  topics: ["Claude Code", "Claude Team", "AI spend"],
  publishedAt: "2026-12-11",
  updatedAt: "2026-12-11",
  readingMinutes: 4,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.limits,
  socialImage: socialImage(slug, "Claude Code cost and usage for a team: what it costs per developer and how to track it"),
  card: cardImage(slug, "Each person’s Claude limit use and seat type"),
  relatedPaths: [
    "/guides/claude-usage-tracker",
    "/guides/claude-usage-credits",
    "/blog/check-claude-team-usage",
    "/guides/claude-premium-vs-standard-seat",
  ],
  steps: {
    title: "How to track Claude Code cost for a team",
    items: [
      {
        id: "your-own-session",
        title: "Your own session",
        body: [text("Run "), text("/usage", true), text(" in Claude Code. Estimated cost and tokens by model for this session.")],
      },
      {
        id: "team-seats",
        title: "On Team or Enterprise seats",
        body: [text("Analytics", true), text(" → "), text("Export spend report", true), text(". Spend per person and model, a day behind.")],
      },
      {
        id: "on-the-api",
        title: "On the Claude API",
        body: [text("Console → "), text("Cost", true), text(". Set "), text("workspace spend limits", true), text("; the Claude Code Analytics API gives cost per user.")],
      },
      {
        id: "across-the-team",
        title: "Across every developer",
        body: [text("See each person’s limit use and cost in one place, whichever way they pay.")],
        image: images.limits,
      },
    ],
  },
  conversion: {
    gap: {
      title: "Seats, credits and API keys are three different bills.",
      body: [
        text("A team often pays for Claude Code all three ways at once: Team seats, usage credits on top, and an API key someone expensed. Each has its own report. UseJunction puts seats and usage for every tool on one Cost page, per person."),
      ],
      image: images.cost,
    },
    team: signUp("See my team’s Claude Code cost"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See what Claude Code costs per developer.",
    primary: { label: "See my team’s Claude Code cost", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "How much does Claude Code cost per developer?" },
    {
      type: "table",
      caption: "Anthropic's average Claude Code cost figures",
      captionHidden: true,
      columns: ["Measure", "Anthropic’s figure"],
      rows: [
        ["Per developer per active day", "About $13"],
        ["Per developer per month", "$150–250"],
        ["Share of users under $30 per active day", "90%"],
      ],
    },
    {
      type: "paragraph",
      content: [
        text("These are API-rate figures from enterprise deployments. On a Team plan the seat price is fixed ($25 a month for Standard, $125 for Premium, billed monthly), and only usage credits above the seat are billed at API rates."),
      ],
    },
    { type: "heading", text: "The three ways a team pays for Claude Code" },
    {
      type: "table",
      caption: "How a team pays for Claude Code, and where to see the cost",
      captionHidden: true,
      columns: ["How you pay", "What you pay", "Where to see cost per person"],
      rows: [
        ["Team or Enterprise seats", "Per seat, plus usage credits above the allowance", "Analytics → spend report CSV, daily"],
        ["Claude API (Console)", "Per token at API rates", "Console Cost page; Claude Code Analytics API"],
        ["Bedrock, Google Cloud, Microsoft Foundry", "Per token, on your cloud bill", "Your cloud provider’s billing console"],
      ],
    },
    { type: "heading", text: "How do I see Claude Code usage per person?" },
    {
      type: "paragraph",
      content: [
        text("On Team, Owners open "),
        text("Analytics", true),
        text(" and use the Claude Code page’s export for activity, or the spend report for spend per person and model. On the API, OpenTelemetry is the only option that streams each user’s token and cost metrics into your own monitoring as they happen. Neither shows how close each person is to their seat’s limit."),
      ],
    },
    { type: "heading", text: "Why Claude Code costs more some weeks" },
    {
      type: "list",
      items: [
        [text("The model. ", true), text("The largest model costs several times more per token than the smaller ones.")],
        [text("Long sessions. ", true), text("Context grows through a session, so later turns cost more.")],
        [text("Subagents, skills and MCP servers. ", true), text("/usage shows each one’s share, so you can see what to trim.")],
      ],
    },
  ],
  faq: [
    {
      question: "How much does Claude Code cost per developer?",
      answer:
        "Anthropic’s average is about $13 per developer per active day and $150–250 per developer per month at API rates, with 90% of users under $30 a day. On Team seats you pay the seat price plus any usage credits.",
    },
    {
      question: "Is Claude Code included in Claude Team seats?",
      answer: "Yes. Each member’s Claude Code use draws on their seat’s 5-hour and weekly allowance, shared with Claude chat and Cowork.",
    },
    {
      question: "How do I see Claude Code cost per user?",
      answer:
        "On Team or Enterprise, export the spend report from Analytics. On the API, use the Console’s Cost page or the Claude Code Analytics API. Each developer can run /usage for their own session.",
    },
    {
      question: "Can I cap what Claude Code costs?",
      answer:
        "Yes. On the API, set workspace spend limits in the Console. On Team, an Owner sets a monthly spend limit for usage credits in Organization settings → Usage.",
    },
  ],
};
