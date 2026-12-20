import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "copilot-ai-credits";

// Checked 2026-12-19 against GitHub's own pages, read logged out:
//   Models and pricing (1 AI credit = $0.01, per-token rates)   docs.github.com/en/copilot/reference/copilot-billing/models-and-pricing
//   Plans and included credits                                  github.com/features/copilot/plans, docs.github.com/en/copilot/get-started/plans
//   Pooling and reset                                           docs.github.com/en/copilot/concepts/billing-and-usage/organizations-and-enterprises/billing
//   Where to see usage                                          docs.github.com/en/copilot/how-tos/manage-and-track-spending/monitor-ai-usage
//   The usage report and its columns                            docs.github.com/en/billing/reference/billing-reports
// The docs list per-user budgets under enterprise only while the 1 June changelog says organizations too, so the
// step names the budget and not who can scope it to a user. Not checked in a signed-in account.
// Search queries (Google autocomplete, 2026-12-19): "copilot ai credits", "copilot ai credits cost", "copilot ai credits to
// dollars", "copilot ai credits explained", "copilot credits per user", "github copilot business credits per user".
const images = {
  plans: shot(
    slug,
    "business-plans",
    "GitHub’s Copilot pricing page, For businesses tab: Business at $19 per user a month with 1,900 credits per user, and Enterprise at $39 with 2,000 more credits per user",
    752,
    435,
  ),
  cost: shot(
    slug,
    "cost",
    "UseJunction Cost page for Northwind Labs, an example team: $557 a month on four paid plans, with up to $109 a month going to Cursor, ChatGPT, Claude and Copilot seats nobody used in the last 30 days",
    752,
    240,
  ),
};

export const COPILOT_AI_CREDITS_POST: BlogPost = {
  slug,
  path: "/guides/copilot-ai-credits",
  title: "GitHub Copilot AI Credits Explained: What They Cost and Who Uses Them",
  seoTitle: "GitHub Copilot AI Credits: Cost, Plans and Usage per User",
  description:
    "One Copilot AI credit is $0.01. What each plan includes, how credits are spent, where to see your own usage, and how admins see credits per user.",
  answer:
    "One GitHub Copilot AI credit is worth $0.01. Since 1 June 2026, chat and agent requests spend credits per token, priced by the model used, while code completions stay free of credits on paid plans. Pro includes 1,500 credits a month, Pro+ 7,000 and Max 20,000. Business includes 1,900 per user and Enterprise 3,900, pooled across the organization. You see your own usage under Settings → Billing → AI usage, or under Copilot settings on a company seat. Admins see it under Billing & Licensing → Usage → AI usage, and the downloadable AI usage report has a username column.",
  takeaways: [
    "1 AI credit = $0.01. Chat and agents spend credits per token; completions cost none on paid plans.",
    "Business includes 1,900 credits per user a month and Enterprise 3,900, pooled, reset on the 1st.",
    "Admins see credits per user in the AI usage report under Billing & Licensing → Usage.",
  ],
  primaryKeyword: "copilot ai credits",
  secondaryKeywords: [
    "github copilot ai credits",
    "copilot ai credits cost",
    "copilot ai credits to dollars",
    "copilot ai credits explained",
    "copilot credits per user",
    "github copilot business credits per user",
    "copilot premium requests",
  ],
  topics: ["GitHub Copilot", "AI credits", "AI spend"],
  software: [{ name: "GitHub Copilot", url: "https://github.com/features/copilot", sameAs: ["https://docs.github.com/en/copilot", "https://en.wikipedia.org/wiki/GitHub_Copilot"] }],
  sources: [
    { name: "GitHub Docs: Copilot models and pricing", url: "https://docs.github.com/en/copilot/reference/copilot-billing/models-and-pricing" },
    { name: "GitHub Copilot plans", url: "https://github.com/features/copilot/plans" },
    { name: "GitHub Docs: Copilot billing for organizations and enterprises", url: "https://docs.github.com/en/copilot/concepts/billing-and-usage/organizations-and-enterprises/billing" },
    { name: "GitHub Docs: Monitor AI usage", url: "https://docs.github.com/en/copilot/how-tos/manage-and-track-spending/monitor-ai-usage" },
    { name: "GitHub Docs: Billing reports", url: "https://docs.github.com/en/billing/reference/billing-reports" },
  ],
  publishedAt: "2026-12-19",
  updatedAt: "2026-12-19",
  readingMinutes: 3,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.plans,
  socialImage: socialImage(slug, "GitHub Copilot AI credits explained"),
  card: cardImage(slug, "What a team pays for Copilot and what it used"),
  relatedPaths: ["/guides/see-plan-usage-and-waste", "/blog/see-my-teams-ai-spend", "/blog/grok-build-vs-claude-code-vs-codex-pricing", "/guides/personal-vs-company-api-keys"],
  steps: {
    title: "How do GitHub Copilot AI credits work?",
    items: [
      {
        id: "one-cent",
        title: "One credit is one cent",
        body: [text("1 AI credit = $0.01", true), text(". Chat and agents spend credits per token, priced by model. Code completions cost no credits on paid plans.")],
      },
      {
        id: "included",
        title: "Check what your plan includes",
        body: [text("Pro gets 1,500 credits a month, Pro+ 7,000, Max 20,000. Business gets "), text("1,900 per user", true), text(" and Enterprise 3,900, pooled across the organization.")],
        image: images.plans,
      },
      {
        id: "your-usage",
        title: "See your own credits",
        body: [
          text("Personal plan: "),
          text("Settings", true),
          text(" → "),
          text("Billing", true),
          text(" → "),
          text("AI usage", true),
          text(". Company seat: your profile picture → "),
          text("Copilot settings", true),
          text(" → "),
          text("Usage this cycle", true),
          text("."),
        ],
      },
      {
        id: "per-user",
        title: "See credits per user",
        body: [
          text("Billing & Licensing", true),
          text(" → "),
          text("Usage", true),
          text(" → "),
          text("AI usage", true),
          text(". Enterprise owners filter by user. Organization owners click "),
          text("Get usage report", true),
          text(" and read the username column."),
        ],
      },
      {
        id: "budget",
        title: "Cap the overage",
        body: [
          text("Past the included credits you pay $0.01 each. To stop that: "),
          text("Budgets and alerts", true),
          text(" → "),
          text("New budget", true),
          text(" → "),
          text("AI credits budget", true),
          text("."),
        ],
      },
    ],
  },
  conversion: {
    gap: {
      title: "GitHub only counts Copilot.",
      body: [text("Credits are one line of the AI bill. This example team pays $557 a month across four tools, and $109 of it goes to seats nobody used in 30 days.")],
      image: images.cost,
    },
    team: signUp("See my team’s AI bill"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Copilot, Claude, Codex and Grok Build on one bill.",
    primary: { label: "See my team’s AI bill", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "Credits included in each Copilot plan" },
    {
      type: "table",
      caption: "GitHub Copilot plans: price, AI credits included each month and their dollar value",
      captionHidden: true,
      columns: ["Plan", "A month", "Credits a month", "Worth"],
      rows: [
        ["Pro", "$10", "1,500", "$15"],
        ["Pro+", "$39", "7,000", "$70"],
        ["Max", "$100", "20,000", "$200"],
        ["Business", "$19 a user", "1,900 a user, pooled", "$19"],
        ["Enterprise", "$39 a user", "3,900 a user, pooled", "$39"],
      ],
    },
    { type: "heading", text: "What a million tokens costs in credits" },
    {
      type: "table",
      caption: "AI credits per million tokens for three Copilot models",
      captionHidden: true,
      columns: ["Model", "Input", "Output"],
      rows: [
        ["Claude Haiku 4.5", "100 credits ($1)", "500 credits ($5)"],
        ["Claude Sonnet 4.6", "300 credits ($3)", "1,500 credits ($15)"],
        ["GPT-5.6 Sol", "400 credits ($4)", "2,000 credits ($20)"],
      ],
    },
  ],
  faq: [
    {
      question: "How much is one GitHub Copilot AI credit?",
      answer: "One GitHub Copilot AI credit is one cent. GitHub prices each request by its tokens and model, then converts the total into credits at 1 AI credit = $0.01.",
    },
    {
      question: "How do I convert Copilot AI credits to dollars?",
      answer: "Divide Copilot AI credits by 100 to get dollars: 1,900 credits are $19 and 7,000 are $70. Extra usage is billed at the same $0.01 a credit.",
    },
    {
      question: "How many AI credits does Copilot Business include?",
      answer: "Copilot Business includes 1,900 AI credits per user a month, and Enterprise 3,900. They are pooled across the billing entity and reset on the 1st of the month, with nothing carried over.",
    },
    {
      question: "What happens when Copilot credits run out?",
      answer:
        "When Copilot credits run out on a personal plan, you set a budget for extra usage at $0.01 a credit, upgrade, or wait for the reset. On Business and Enterprise, usage carries on as paid usage unless an admin turns that policy off. There is no fallback model.",
    },
    {
      question: "Are Copilot premium requests gone?",
      answer: "Mostly. GitHub replaced premium requests with AI credits on 1 June 2026. Annual Pro and Pro+ subscribers keep premium requests until their plan ends.",
    },
    {
      question: "Do Claude Code and Codex use Copilot credits?",
      answer: "Claude Code and Codex use Copilot credits only when they run through Copilot. Usage on a developer’s own Claude or ChatGPT plan never appears in GitHub’s billing.",
    },
  ],
};
