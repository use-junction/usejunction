import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "codexbar-for-windows";

// Read 2026-12-19 from the projects' own pages. Recheck before editing: both ship often.
//   CodexBar       github.com/steipete/CodexBar README and codexbar.app: "Requires macOS 14+ (Sonoma)", a Linux desktop app,
//                  a codexbar CLI for macOS and Linux, v0.87.0 (2026-12-13), MIT. Its "Looking for a Windows version?"
//                  section links Win-CodexBar and CodexBar for Windows.
//   Win-CodexBar   github.com/Finesssee/Win-CodexBar (redirects to nesszer/): a fork, MIT, v0.87.0 (2026-12-15). Its README
//                  warns that releases are not code-signed and Defender or SmartScreen may block them, and names
//                  GitHub Releases and "winget install Finesssee.Win-CodexBar" as the only official downloads.
//   codex-minibar  github.com/vertopolkaLF/codex-minibar: separate project, Codex limits only.
//   CodexBarWin    github.com/nek0der/CodexBarWin: needs WSL2 and the CodexBar CLI.
//   "Claude not detected": CodexBar issues #2899 and #2921.
// Search queries (Google autocomplete, 2026-12-19): "codexbar windows", "codexbar alternatives", "codexbar claude not detected".
const images = {
  codexbar: shot(slug, "codexbar-app", "codexbar.app on 19 December 2026: “Every AI coding limit, in your menu bar”, a Download for macOS button and the line “Free & open source · macOS 14+”", 752, 386),
  port: shot(
    slug,
    "win-codexbar",
    "The Win-CodexBar README on GitHub: a Windows tray app that shows how much of your AI coding-tool quota you have used, described as a Windows port of CodexBar for macOS",
    600,
    444,
  ),
  limits: shot("codexbar-for-teams", "limits", "UseJunction Claude page: each person's weekly and 5-hour limit use and when it resets; Priya is at 97% of her weekly limit", 752, 460),
};

export const CODEXBAR_FOR_WINDOWS_POST: BlogPost = {
  slug,
  path: "/blog/codexbar-for-windows",
  title: "CodexBar for Windows: What Works Today",
  seoTitle: "CodexBar for Windows: Ports and Alternatives That Work",
  description:
    "CodexBar has no official Windows build. The community port its README links to, other ways to see Codex and Claude limits on Windows, and a team view.",
  answer:
    "CodexBar has no official Windows build. It needs macOS 14 or newer and also ships a Linux desktop app. For Windows, CodexBar’s own README links to Win-CodexBar, a community fork that puts the same limits in the system tray and installs with winget install Finesssee.Win-CodexBar. Its releases are not code-signed, so Windows Defender or SmartScreen may warn. Without any app, Codex shows your limits with /status or at chatgpt.com/codex/settings/usage. For a whole team on Windows and macOS, UseJunction shows every developer’s limits in one dashboard.",
  takeaways: [
    "CodexBar runs on macOS 14+ and Linux. There is no official Windows build.",
    "Win-CodexBar is the community port CodexBar’s README links to. It is unsigned.",
    "Codex shows its own limits with /status and at chatgpt.com/codex/settings/usage.",
  ],
  primaryKeyword: "codexbar windows",
  secondaryKeywords: ["codexbar for windows", "codexbar alternatives", "win-codexbar", "codexbar windows alternative", "codex usage limits windows", "codexbar claude not detected"],
  topics: ["CodexBar", "Codex", "Claude Code", "Usage limits"],
  software: [
    { name: "CodexBar", url: "https://codexbar.app", sameAs: ["https://github.com/steipete/CodexBar"] },
    // The repository moved from Finesssee/ to nesszer/; the winget id kept the old name.
    { name: "Win-CodexBar", url: "https://github.com/nesszer/Win-CodexBar" },
  ],
  sources: [
    { name: "CodexBar README", url: "https://github.com/steipete/CodexBar" },
    { name: "CodexBar site", url: "https://codexbar.app/" },
    { name: "Win-CodexBar README", url: "https://github.com/nesszer/Win-CodexBar" },
    { name: "codex-minibar", url: "https://github.com/vertopolkaLF/codex-minibar" },
    { name: "CodexBarWin", url: "https://github.com/nek0der/CodexBarWin" },
  ],
  publishedAt: "2026-12-19",
  updatedAt: "2026-12-19",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.codexbar,
  socialImage: socialImage(slug, "CodexBar for Windows: what works today"),
  card: cardImage(slug, "Each person’s Claude limits and when they reset"),
  relatedPaths: ["/blog/codexbar-for-teams", "/compare/codexbar", "/guides/claude-team-usage-limits", "/guides/see-plan-usage-and-waste"],
  steps: {
    title: "Is there a CodexBar for Windows?",
    items: [
      {
        id: "official",
        title: "Not from CodexBar itself",
        body: [text("CodexBar needs "), text("macOS 14 or newer", true), text(", and has a Linux desktop app. Version 0.87.0, from December 2026, ships no Windows build.")],
        image: images.codexbar,
      },
      {
        id: "win-codexbar",
        title: "Its README points to Win-CodexBar",
        body: [text("A community fork with a tray icon. Install it with "), text("winget install Finesssee.Win-CodexBar", true), text(". Releases are unsigned, so Windows Defender may warn.")],
        image: images.port,
      },
      {
        id: "ask-codex",
        title: "Or ask Codex directly",
        body: [text("Type "), text("/status", true), text(" in Codex, or open "), text("chatgpt.com/codex/settings/usage", true), text(". Both show your remaining allowance and when it resets.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "A tray icon shows one laptop.",
      body: [text("Nobody else sees who is about to hit a limit. Example team in UseJunction, on Windows and macOS: Priya is at 97% of her weekly Claude limit.")],
      image: images.limits,
    },
    team: signUp("See my team’s limits"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Every developer’s limits, on Windows and macOS.",
    primary: { label: "See my team’s limits", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "Ways to see your limits on Windows" },
    {
      type: "table",
      caption: "Ways to see Codex and Claude limits on Windows",
      captionHidden: true,
      columns: ["Option", "What it is", "Covers"],
      rows: [
        ["Win-CodexBar", "Community fork of CodexBar. Tray app, unsigned", "Codex, Claude and 100+ other providers"],
        ["codex-minibar", "A separate small project", "Codex limits only"],
        ["CodexBarWin", "Needs WSL2 and the CodexBar CLI", "Claude, Codex and Gemini"],
        ["UseJunction", "A terminal table and a team dashboard", "9 tools, with Claude Code, Codex, Cursor and Copilot"],
      ],
    },
  ],
  faq: [
    {
      question: "Is there an official CodexBar for Windows?",
      answer: "No, there is no official CodexBar for Windows. Its README has a “Looking for a Windows version?” section that links to two community projects, Win-CodexBar and CodexBar for Windows.",
    },
    {
      question: "What are the CodexBar alternatives on Windows?",
      answer:
        "On Windows, Win-CodexBar is the closest to CodexBar, with the same limits in the system tray. codex-minibar shows Codex limits only, and CodexBarWin needs WSL2. For a whole team, UseJunction shows everyone’s limits in one dashboard.",
    },
    {
      question: "Is Win-CodexBar safe?",
      answer:
        "Win-CodexBar is open source under the MIT licence and linked from CodexBar’s README. Releases are not code-signed, so Defender or SmartScreen may block them. Its README says to install only from GitHub Releases or winget.",
    },
    {
      question: "Does CodexBar work on Linux?",
      answer: "Yes. CodexBar has a Linux desktop app, and a codexbar command-line tool for macOS and Linux.",
    },
    {
      question: "Why does CodexBar say Claude is not detected?",
      answer:
        "CodexBar looks for the Claude Code command-line tool, not the Claude desktop app. Update CodexBar first. Without the CLI, sign in at claude.ai in a browser and set Usage source to Web.",
    },
  ],
};
