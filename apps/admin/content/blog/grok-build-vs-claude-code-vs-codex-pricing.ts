import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "grok-build-vs-claude-code-vs-codex-pricing";

// Prices read off each vendor's own pricing page, logged out, on 2026-12-19. The three screenshots are those pages.
//   Grok Build   grok.com/pricing (Teams tab), docs.grok.com/x-subscription/pricing. Cursor became Grok Build on 30 Nov 2026.
//   Claude Code  claude.com/pricing (Team & Enterprise tab), support.claude.com/en/articles/12005970 (usage credits)
//   Codex        chatgpt.com/pricing (Business & Enterprise tab), help.openai.com/en/articles/12642688 (limits and credits)
// OpenAI's pages disagree on the minimum number of Business seats, so the post gives none.
// Search queries (Google autocomplete, 2026-12-19): "grok build vs claude code", "grok build vs claude code vs codex",
// "grok build pricing", "grok build vs cursor".
const images = {
  grok: shot(slug, "grok-teams", "Grok’s pricing page, Teams tab: $30 per seat a month on Premium, with Super and Ultra tiers and an individual usage pool per person", 556, 210),
  claude: shot(
    slug,
    "claude-team",
    "Claude’s pricing page, Team plan: Standard seat $20 a month billed annually or $25 monthly, Premium seat $100 billed annually or $125 monthly with 5x more usage",
    465,
    265,
  ),
  chatgpt: shot(
    slug,
    "chatgpt-business",
    "ChatGPT’s pricing page, Business plan: Standard seat $20 a month billed annually or $25 monthly, Premium seat $100 or $125 with no 5-hour limit",
    552,
    305,
  ),
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction’s Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const GROK_BUILD_VS_CLAUDE_CODE_VS_CODEX_PRICING_POST: BlogPost = {
  slug,
  path: "/blog/grok-build-vs-claude-code-vs-codex-pricing",
  title: "Grok Build vs Claude Code vs Codex: What Each Costs a Team",
  seoTitle: "Grok Build vs Claude Code vs Codex: Team Pricing Compared",
  description:
    "Team seat prices for Grok Build, Claude Code and Codex in December 2026: what a seat costs, what it includes, and what you pay past the limit.",
  answer:
    "In December 2026 a team seat costs $30 a month for Grok Build, and $25 a month for Claude Code or Codex, or $20 if billed annually. Grok Build, the renamed Cursor, has no annual billing and offers bigger seats at $100 and $200. Claude Team and ChatGPT Business both offer a Premium seat at $125 a month, or $100 billed annually. None of the seats covers usage past the limit: Claude sells usage credits at API prices, ChatGPT draws on workspace credits and Grok Build on prepaid credit. The real cost depends on which seat each person needs.",
  takeaways: [
    "Entry team seat a month: Grok Build $30, Claude Code $25, Codex $25. Claude and Codex drop to $20 on annual billing.",
    "Bigger seats: Grok Build $100 or $200, Claude and Codex $125.",
    "Usage past the limit is extra on all three.",
  ],
  primaryKeyword: "grok build vs claude code",
  secondaryKeywords: [
    "grok build vs claude code vs codex",
    "grok build pricing",
    "grok build vs cursor",
    "claude code vs codex pricing",
    "claude code team pricing",
    "codex team pricing",
    "grok build teams price",
  ],
  topics: ["Grok Build", "Claude Code", "Codex", "AI spend"],
  software: [
    { name: "Grok Build", url: "https://grok.com/product/build", sameAs: ["https://cursor.com"] },
    { name: "Claude Code", url: "https://claude.com/product/claude-code", sameAs: ["https://github.com/anthropics/claude-code"] },
    { name: "Codex", url: "https://openai.com/codex/", sameAs: ["https://github.com/openai/codex", "https://en.wikipedia.org/wiki/OpenAI_Codex"] },
  ],
  sources: [
    { name: "Grok pricing", url: "https://grok.com/pricing" },
    { name: "Claude pricing", url: "https://claude.com/pricing" },
    { name: "ChatGPT pricing", url: "https://chatgpt.com/pricing/" },
    { name: "Claude Help: Usage credits for Team and seat-based Enterprise plans", url: "https://support.claude.com/en/articles/12005970-manage-usage-credits-for-team-and-seat-based-enterprise-plans" },
    { name: "OpenAI Help: ChatGPT rate card for Plus, Pro and Business", url: "https://help.openai.com/en/articles/12642688-chatgpt-rate-card-for-plus-pro-and-business" },
    { name: "Grok: Cursor is now Grok Build", url: "https://grok.com/news/cursor-is-now-grok-build" },
  ],
  publishedAt: "2026-12-19",
  updatedAt: "2026-12-19",
  readingMinutes: 3,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.grok,
  socialImage: socialImage(slug, "Grok Build vs Claude Code vs Codex: what each costs a team"),
  card: cardImage(slug, "Grok’s Teams pricing: $30 per seat a month"),
  relatedPaths: ["/guides/grok-build-usage-limits", "/guides/claude-premium-vs-standard-seat", "/guides/copilot-ai-credits", "/guides/see-plan-usage-and-waste"],
  steps: {
    title: "What does each one cost a team?",
    items: [
      {
        id: "grok-build",
        title: "Grok Build: $30 a seat",
        body: [text("Teams seats are "), text("$30, $100 or $200", true), text(" a month, billed monthly. The pool covers Grok’s own models. Claude and GPT models bill from prepaid credit.")],
        image: images.grok,
      },
      {
        id: "claude-code",
        title: "Claude Code: $25 a seat",
        body: [text("A Team Standard seat is "), text("$25", true), text(" a month, or $20 billed annually. Premium is $125, or $100, with five times the usage. Teams are 2 to 150 people.")],
        image: images.claude,
      },
      {
        id: "codex",
        title: "Codex: $25 a seat",
        body: [text("Codex comes with ChatGPT Business. Standard is "), text("$25", true), text(" a month, or $20 billed annually. Premium is $125, or $100, with no 5-hour limit.")],
        image: images.chatgpt,
      },
      {
        id: "past-the-limit",
        title: "Add what you pay past the limit",
        body: [text("Claude sells usage credits at API prices. ChatGPT draws on workspace credits. Grok Build uses prepaid credit. No seat includes them.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "No price page says which seat each person needs.",
      body: [text("A wrong guess costs $100 a month per person. Example team in UseJunction: Priya is on a Standard Claude seat at 97% of her weekly limit. Marcus is on Premium at 58%.")],
      image: images.limits,
    },
    team: signUp("See who needs which seat"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See who needs which seat before you buy.",
    primary: { label: "See who needs which seat", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "Team seat prices, side by side" },
    {
      type: "table",
      caption: "Team seat prices for Grok Build, Claude Code and Codex, December 2026",
      captionHidden: true,
      columns: ["", "Grok Build", "Claude Code", "Codex"],
      rows: [
        ["Entry seat, monthly", "$30", "$25", "$25"],
        ["Entry seat, annual", "No annual billing", "$20", "$20"],
        ["Bigger seat", "$100 or $200", "$125, or $100 annual", "$125, or $100 annual"],
        ["Limits", "A weekly pool", "5-hour and weekly", "5-hour and weekly. Premium is weekly only"],
        ["Past the limit", "Prepaid credit", "Usage credits at API prices", "Workspace credits"],
      ],
    },
    { type: "heading", text: "On your own" },
    {
      type: "table",
      caption: "Individual plan prices for Grok Build, Claude Code and Codex, December 2026",
      captionHidden: true,
      columns: ["", "Plans a month"],
      rows: [
        ["Grok Build", "Plus $8, Premium $30, Super $100, Ultra $200"],
        ["Claude Code", "Pro $20, Max $100, Ultra $200"],
        ["Codex", "ChatGPT Plus $20, Pro from $100"],
      ],
    },
  ],
  faq: [
    {
      question: "Is Grok Build the same as Cursor?",
      answer: "Yes. Cursor was renamed Grok Build on 30 November 2026. Older Cursor plans, such as Teams at $40 a seat, carry on as legacy plans.",
    },
    {
      question: "How much does Grok Build cost?",
      answer: "For one person, Grok Build costs $8 a month on Plus, $30 on Premium, $100 on Super and $200 on Ultra. A Teams seat is $30, $100 or $200 a month, billed monthly only.",
    },
    {
      question: "Which is cheapest for a team of ten?",
      answer:
        "For ten people on entry seats billed monthly, Claude Code and Codex are $250 a month and Grok Build is $300. Annual billing takes Claude and Codex to $200. The total moves with how many people need the bigger seat.",
    },
    {
      question: "Is Grok Build cheaper than Claude Code?",
      answer: "For one person at the low end, yes: Grok Build Plus is $8 a month and Claude Pro is $20. For a team, Grok Build’s entry seat is $30 against Claude’s $25.",
    },
    {
      question: "Can a team mix seat types?",
      answer: "Yes, on all three. Claude Team mixes Standard and Premium seats, ChatGPT Business lets you mix and match seat types, and Grok Teams puts every tier on one bill.",
    },
  ],
};
