import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "personal-vs-company-api-keys";

const images = {
  accounts: shot(
    slug,
    "tool-accounts",
    "UseJunction Tool accounts page: personal logins on work machines, how many the company also pays a seat for, and how many have no company seat, with a row per person and tool",
    752,
    470,
  ),
};

export const PERSONAL_VS_COMPANY_API_KEYS_POST: BlogPost = {
  slug,
  path: "/guides/personal-vs-company-api-keys",
  title: "Detect Personal vs Company Accounts and API Keys on AI Coding Tools",
  seoTitle: "Find Personal Accounts and API Keys on AI Coding Tools",
  description:
    "Find developers using personal Claude, ChatGPT or Cursor accounts and keys on work machines, including the ones the company also pays a seat for.",
  answer:
    "To find personal accounts on your team’s AI coding tools, look at which login each tool uses on each work laptop, not at the vendor’s admin, which only lists company accounts. In UseJunction, Tool accounts lists every login on every connected machine as company, personal or unknown. It flags personal logins where the company also pays a seat (paid twice) and personal logins with no company seat at all. Fix provisioning first, then decide on policy.",
  takeaways: [
    "Vendor admins only list company accounts. A personal plan never shows up on the company invoice.",
    "Check which login each tool uses on each work machine.",
    "Paid twice (personal login plus a company seat) is the quickest saving.",
  ],
  primaryKeyword: "personal API key detection AI coding tools",
  secondaryKeywords: ["company vs personal keys Cursor", "personal Claude account at work", "shadow IT AI coding", "personal ChatGPT account work laptop"],
  topics: ["AI spend", "Personal accounts", "API keys"],
  publishedAt: "2026-07-19",
  updatedAt: "2026-12-01",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.accounts,
  socialImage: socialImage(slug, "Detect personal vs company accounts on AI coding tools"),
  card: cardImage(slug, "Personal logins on work machines, by person and tool"),
  relatedPaths: [
    "/guides/track-ai-team-spend",
    "/guides/see-team-ai-coding-usage",
    "/compare/helicone",
  ],
  steps: {
    title: "How to find personal logins",
    items: [
      {
        id: "tool-accounts",
        title: "Open Tool accounts",
        body: [text("Every login on every connected machine: "), text("company", true), text(", "), text("personal", true), text(" or "), text("unknown", true), text(".")],
        image: images.accounts,
      },
      {
        id: "paid-twice",
        title: "Start with Paid twice",
        body: [text("A personal login where the company also pays a seat. Cancel one of them.")],
      },
      {
        id: "export",
        title: "Export the list",
        body: [text("Export CSV", true), text(". One row per person, tool and login.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "The vendor’s admin can’t see personal accounts.",
      body: [text("A developer on their own Claude or ChatGPT plan isn’t in your org, so they’re not in its admin. You only see it from the laptop.")],
    },
    team: signUp("Find personal logins"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See which logins your team really uses.",
    primary: { label: "Find personal logins", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "What each finding means" },
    {
      type: "table",
      caption: "What each kind of login finding means and what to do",
      captionHidden: true,
      columns: ["What you see", "Means", "Do"],
      rows: [
        ["Personal login, company seat too", "The company pays twice", "Move them to the company login, or cancel the seat"],
        ["Personal login, no company seat", "Work on a plan you don’t control", "Offer a company seat"],
        ["Unknown", "The tool didn’t say which account", "Ask the person"],
      ],
    },
  ],
  faq: [
    {
      question: "Does this need a proxy?",
      answer: "No. A small agent on each laptop reads which account each tool is logged in with. No traffic is intercepted.",
    },
    {
      question: "Does it read prompts or code?",
      answer: "No. Only which account is used and how much.",
    },
    {
      question: "Can people keep a personal plan?",
      answer: "That’s your policy. UseJunction shows it, it doesn’t block it.",
    },
  ],
};
