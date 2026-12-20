import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";
import { TEAM_PRICE_PER_DEV_USD, USER_LIMIT_FREE } from "@/lib/saas-billing/entitlements";

const slug = "litellm-alternative-claude-code-spend";

// LiteLLM facts are from its own docs and site, read 2026-12-19. The two screenshots are from the first page.
//   Use your Claude subscription with Claude Code   docs.litellm.ai/docs/tutorials/claude_code_max_subscription
//       (proxy v1.81.14+ with PostgreSQL; "LiteLLM reports cost at Anthropic API list prices, even for subscription
//        requests"; "Your Claude plan controls model access and quota")
//   Virtual keys                                    docs.litellm.ai/docs/proxy/virtual_keys
//   Codex on a ChatGPT login                        docs.litellm.ai/docs/tutorials/openai_codex_byok ("a recorded cost of $0")
//   Pricing                                         litellm.ai/pricing (open source $0, Enterprise "Talk to sales")
//   Security posts                                  docs.litellm.ai/blog/security-update-march-2026, .../security-incident-oct-21-2026
// Search query: "litellm alternative" (Google Trends, about 290-440 a month, 2026-12-19) and "litellm alternatives" (autocomplete).
const images = {
  connect: shot(
    slug,
    "connect",
    "From LiteLLM’s docs: the shell lines that send Claude Code through the proxy, unsetting the Anthropic key variables and setting ANTHROPIC_BASE_URL and ANTHROPIC_CUSTOM_HEADERS with a virtual key",
    600,
    116,
  ),
  billing: shot(
    slug,
    "billing",
    "From LiteLLM’s docs, Limits and billing: your Claude plan controls model access and quota, and LiteLLM reports cost at Anthropic API list prices, even for subscription requests",
    600,
    169,
  ),
  people: shot(
    "codexbar-for-teams",
    "people",
    "UseJunction People page for Northwind Labs with the Invite teammates button, and each member with their machine, requests and plan use across their AI tools",
    752,
    500,
  ),
};

export const LITELLM_ALTERNATIVE_CLAUDE_CODE_SPEND_POST: BlogPost = {
  slug,
  path: "/blog/litellm-alternative-claude-code-spend",
  title: "LiteLLM Alternative for Claude Code Spend: See It Without a Proxy",
  seoTitle: "LiteLLM Alternative: See Claude Code Spend Without a Proxy",
  description:
    "A LiteLLM alternative for Claude Code spend: how LiteLLM tracks it per developer, what it takes to run, what it can’t see, and a way with no proxy.",
  answer:
    "LiteLLM tracks Claude Code spend by sitting in the request path. You run its proxy with a PostgreSQL database, give each developer a virtual key, and point Claude Code at the proxy with ANTHROPIC_BASE_URL. Its logs then show model, tokens and cost per key, at API list prices even on a Claude subscription. It does not track plan limits, and it only sees requests that go through it. If you only need to see spend, UseJunction reads the usage files on each developer’s laptop instead, with no proxy to run. LiteLLM remains the choice when you need to route requests or block them at a budget.",
  takeaways: [
    "LiteLLM needs a proxy, PostgreSQL and a virtual key per developer.",
    "It records tokens and cost per key at API list prices. Plan limits are not tracked.",
    "To see spend without a proxy, read the usage files on each laptop.",
  ],
  primaryKeyword: "litellm alternative",
  secondaryKeywords: ["litellm alternatives", "litellm claude code", "claude code spend tracking", "litellm claude code subscription", "track claude code usage per developer", "claude code cost per developer"],
  topics: ["LiteLLM", "Claude Code", "AI spend"],
  software: [{ name: "LiteLLM", url: "https://www.litellm.ai", sameAs: ["https://github.com/BerriAI/litellm", "https://en.wikipedia.org/wiki/LiteLLM"] }],
  sources: [
    { name: "LiteLLM docs: Use your Claude subscription with Claude Code", url: "https://docs.litellm.ai/docs/tutorials/claude_code_max_subscription" },
    { name: "LiteLLM docs: Virtual keys", url: "https://docs.litellm.ai/docs/proxy/virtual_keys" },
    { name: "LiteLLM docs: Codex with a ChatGPT login", url: "https://docs.litellm.ai/docs/tutorials/openai_codex_byok" },
    { name: "LiteLLM pricing", url: "https://www.litellm.ai/pricing" },
    { name: "LiteLLM: Security update, March 2026", url: "https://docs.litellm.ai/blog/security-update-march-2026" },
    { name: "LiteLLM: Security incident, 21 October 2026", url: "https://docs.litellm.ai/blog/security-incident-oct-21-2026" },
  ],
  publishedAt: "2026-12-19",
  updatedAt: "2026-12-19",
  readingMinutes: 3,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.people,
  socialImage: socialImage(slug, "A LiteLLM alternative for Claude Code spend, with no proxy"),
  card: cardImage(slug, "Each person’s plan use across their AI tools"),
  relatedPaths: ["/blog/codeburn-alternative-for-teams", "/compare/portkey", "/compare/helicone", "/blog/see-my-teams-ai-spend"],
  steps: {
    title: "How does LiteLLM track Claude Code spend?",
    items: [
      {
        id: "run-the-proxy",
        title: "Run the proxy",
        body: [text("LiteLLM is free and self-hosted. You need the proxy, a "), text("PostgreSQL", true), text(" database and a master key, and you keep them patched.")],
      },
      {
        id: "virtual-keys",
        title: "Give each developer a virtual key",
        body: [text("In the dashboard: "), text("Virtual Keys", true), text(" → "), text("Create New Key", true), text(". Spend is tracked per key, and per user or team when the key carries one.")],
      },
      {
        id: "point-claude-code",
        title: "Point Claude Code at it",
        body: [text("Each developer sets "), text("ANTHROPIC_BASE_URL", true), text(" to the proxy and puts the key in "), text("ANTHROPIC_CUSTOM_HEADERS", true), text(". Subscription logins work from version 1.81.14.")],
        image: images.connect,
      },
      {
        id: "read-logs",
        title: "Read spend in Logs",
        body: [text("Logs", true), text(" show model, tokens and cost per key. Cost is at API list prices, even on a subscription. Plan limits are not tracked.")],
        image: images.billing,
      },
    ],
  },
  conversion: {
    gap: {
      title: "LiteLLM only sees what goes through it.",
      body: [text("A laptop that skips the proxy is missing, and Codex on a ChatGPT login records $0. UseJunction reads each laptop’s usage files, so nothing sits between a developer and their agent.")],
      image: images.people,
    },
    team: signUp("See my team’s spend"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Team spend, with no proxy to run.",
    primary: { label: "See my team’s spend", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "LiteLLM or UseJunction?" },
    {
      type: "table",
      caption: "LiteLLM compared to UseJunction for seeing Claude Code spend",
      captionHidden: true,
      columns: ["", "LiteLLM", "UseJunction"],
      rows: [
        ["How it collects", "A proxy every request passes through", "An agent on each laptop reads usage files"],
        ["You run", "Proxy, PostgreSQL and keys", "Nothing, or self-host it"],
        ["Budgets that block a request", "Yes", "No"],
        ["Routing between models", "Yes", "No"],
        ["Plan limits per person", "No", "Yes"],
        ["Codex on a ChatGPT login", "Tokens, with cost recorded as $0", "Tokens and estimated cost"],
        ["Price", "Free self-hosted. Enterprise on quote", `Free for ${USER_LIMIT_FREE} seats, then $${TEAM_PRICE_PER_DEV_USD} a developer a month`],
      ],
    },
  ],
  faq: [
    {
      question: "Why look for a LiteLLM alternative?",
      answer:
        "Teams look for a LiteLLM alternative mostly because of the work of running a proxy that every request depends on. LiteLLM also reported two supply-chain incidents in 2026: malicious PyPI releases in March, and a compromised release in October.",
    },
    {
      question: "What are the LiteLLM alternatives?",
      answer:
        "For routing requests between models, Portkey and Helicone are other gateways. For only seeing what a team’s Claude Code use costs, UseJunction reads the usage files on each laptop, with no proxy.",
    },
    {
      question: "Does LiteLLM work with a Claude Pro, Max or Team subscription?",
      answer: "Yes. LiteLLM works with Claude subscriptions from proxy version 1.81.14. It records model, tokens and a cost at API list prices. Your Claude plan still sets the quota.",
    },
    {
      question: "Is UseJunction a drop-in replacement for LiteLLM?",
      answer: "No. LiteLLM routes requests, switches models and enforces budgets. UseJunction only reads usage. Pick LiteLLM when you need to route or block.",
    },
    {
      question: "Can I use LiteLLM and UseJunction together?",
      answer: "Yes. Claude Code writes its usage to local files whether or not requests pass through a proxy, and UseJunction reads those files.",
    },
  ],
};
