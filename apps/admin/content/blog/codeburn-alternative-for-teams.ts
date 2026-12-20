import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";
import { TEAM_PRICE_PER_DEV_USD, USER_LIMIT_FREE } from "@/lib/saas-billing/entitlements";

const slug = "codeburn-alternative-for-teams";

// CodeBurn facts are from its README at version 0.9.29, read on 2026-12-19. It ships often: check them again
// before editing (the tool count, the pairing and export commands, the licence). CodeBurn Teams is a paid tier in
// beta sign-up at codeburn.app/teams ("The CLI stays free; Teams is the paid part", maintainer, Discussion #668,
// 2026-09-14), with no price or date as of 2026-12-19. Update the Teams lines when it launches.
const images = {
  codeburn: shot(slug, "codeburn-terminal", "CodeBurn’s terminal dashboard, from its README: one developer’s cost today, by day, by project and by activity", 752, 239),
  work: shot(slug, "work", "UseJunction Work page for Northwind Labs, an example team: $1,109.01 of AI spend in 90 days by repository, with $788.02 on merged work, $149.53 open and $171.46 on work that is not moving", 752, 235),
};

export const CODEBURN_ALTERNATIVE_FOR_TEAMS_POST: BlogPost = {
  slug,
  path: "/blog/codeburn-alternative-for-teams",
  title: "CodeBurn Alternative for Teams: See Every Developer’s AI Coding Spend",
  seoTitle: "CodeBurn Alternative for Teams: See Everyone’s AI Spend",
  description:
    "CodeBurn shows one developer their own AI coding spend. How far it goes for a team, and how to see everyone’s spend by person, repository and pull request.",
  answer:
    "CodeBurn is a free, MIT-licensed tool that shows one developer their own AI coding spend from the files on their machine. Its paid team product, CodeBurn Teams, is a beta sign-up with no price or launch date yet. Today a team can pair machines on one local network or collect an export from each developer, and add the numbers up by hand. To see every developer’s spend in one place, each person installs UseJunction’s agent and signs in. The team then sees spend by person, repository and pull request, and whether the work merged. Developers can keep CodeBurn for themselves.",
  takeaways: [
    "CodeBurn is for one developer. Its paid Teams tier is a beta sign-up with no launch date.",
    "For a team it offers pairing on one local network, or an export from each laptop.",
    "A team view needs every developer’s numbers in one place, matched to pull requests.",
  ],
  primaryKeyword: "CodeBurn alternative",
  secondaryKeywords: [
    "CodeBurn for teams",
    "CodeBurn alternative for teams",
    "UseJunction vs CodeBurn",
    "CodeBurn team dashboard",
    "Claude Code spend for a team",
    "CodeBurn Teams",
    "is CodeBurn free",
  ],
  topics: ["CodeBurn", "Claude Code", "Codex", "AI spend"],
  // Not the unrelated "CodeBurn" security tool on SourceForge.
  software: [{ name: "CodeBurn", url: "https://codeburn.app", sameAs: ["https://github.com/getagentseal/codeburn", "https://www.npmjs.com/package/codeburn"] }],
  publishedAt: "2026-12-19",
  updatedAt: "2026-12-19",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.work,
  socialImage: socialImage(slug, "CodeBurn for teams: see every developer’s AI coding spend"),
  card: cardImage(slug, "A team’s AI spend, and how much of it merged"),
  relatedPaths: ["/compare/ccusage", "/blog/codexbar-for-teams", "/guides/see-team-ai-coding-usage", "/guides/see-plan-usage-and-waste", "/blog/what-is-tokenmaxxing", "/blog/litellm-alternative-claude-code-spend"],
  steps: {
    title: "How far CodeBurn goes for a team",
    items: [
      {
        id: "run-codeburn",
        title: "Each developer runs CodeBurn",
        body: [text("npx codeburn", true), text(" shows that person’s spend by day, project and model. It is free and needs no account.")],
        image: images.codeburn,
      },
      {
        id: "pair-machines",
        title: "Pair machines on one network",
        body: [
          text("codeburn share --pair", true),
          text(" on each laptop, then "),
          text("codeburn devices add", true),
          text(" on yours. You get a total per machine, on the same local network only."),
        ],
      },
      {
        id: "collect-exports",
        title: "Or collect an export from everyone",
        body: [text("codeburn export -f json", true), text(" writes one file per laptop, with costs and project names and no prompts or code. You add them up.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "No laptop shows the team total.",
      body: [text("This example team spent $1,109 in 90 days, and $171 of it went to work that stopped moving. UseJunction adds up every laptop and matches the spend to pull requests.")],
      image: images.work,
    },
    team: signUp("See my team’s spend"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Every developer’s AI coding spend, one view.",
    primary: { label: "See my team’s spend", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "CodeBurn or UseJunction?" },
    {
      type: "table",
      caption: "CodeBurn compared to UseJunction",
      captionHidden: true,
      columns: ["", "CodeBurn", "UseJunction"],
      rows: [
        ["For", "One developer", "The team"],
        ["Tools it reads", "42", "9, with Claude Code, Codex, Cursor and Copilot"],
        ["Finds wasted tokens", "Yes, with codeburn optimize", "No"],
        ["A team view", "Teams, paid, in beta sign-up", "Today, per person, with history"],
        ["Plan limits and seats", "Your own plan", "Everyone’s limits, and seats nobody uses"],
        ["Price", "CLI free and MIT. Teams not priced yet", `Free for ${USER_LIMIT_FREE} seats, then $${TEAM_PRICE_PER_DEV_USD} a developer a month`],
      ],
    },
  ],
  faq: [
    {
      question: "Is there a CodeBurn for teams?",
      answer: "Not yet. CodeBurn Teams is a paid tier in beta sign-up, with no price or launch date in December 2026. Today the free CLI only combines machines on one local network.",
    },
    {
      question: "Is CodeBurn free?",
      answer: "Yes, for one developer. The CLI, desktop app and menu bar app are free and MIT licensed. CodeBurn Teams will be the paid part.",
    },
    {
      question: "What is a CodeBurn alternative for teams?",
      answer: "A tool that puts every developer’s numbers in one place. With UseJunction each person runs one command and signs in, and the team sees spend by person, repository and pull request, with plan limits and seats.",
    },
    {
      question: "Should developers stop using CodeBurn?",
      answer: "No. It reads more tools and finds wasted tokens. UseJunction reads the same files and doesn’t change them, so both can run.",
    },
    {
      question: "How do I see Claude Code spend for a whole team?",
      answer: "Each developer installs the agent and signs in. Their Claude Code, Codex, Cursor and Copilot usage then shows per person, with an estimated cost at API prices.",
    },
  ],
};
