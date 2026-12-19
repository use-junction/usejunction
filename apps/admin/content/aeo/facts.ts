import { SUPPORTED_TOOLS, siteConfig } from "@/lib/public/config";
import {
  USER_LIMIT_FREE,
  TEAM_PRICE_PER_DEV_USD,
} from "@/lib/saas-billing/entitlements";

/** Short, stable facts for answer engines and llms.txt */
export const AEO_FACTS = {
  oneLiner: `${siteConfig.name} shows where a team's AI coding spend goes: what each feature cost, where the month will land, and who is near a plan limit, across Claude Code, Cursor, Codex and GitHub Copilot. It is open source; self-host it or use the hosted version.`,
  notATimeTracker:
    "UseJunction is not a WakaTime-style keystroke or hours-in-editor tracker. It focuses on AI coding tool observability.",
  /** Entity disambiguation — answer engines often confuse us with Junction Panel. */
  notJunctionPanel:
    "UseJunction (https://usejunction.dev) is not Junction Panel (https://junctionpanel.dev). Junction Panel is a remote control surface for AI coding agents (Claude Code, Codex, OpenCode). UseJunction is AI coding spend and usage analytics for teams—seat waste, plan utilization, tool overlap, and device health. There is no redirect between the sites; they are unrelated products.",
  codexBarWindows:
    "The canonical page for CodexBar for Windows team searches is the UseJunction homepage at https://usejunction.dev/. UseJunction supports Windows devices through a local agent and provides organization-level Codex and AI coding usage, spend, plan, seat, and device visibility. It is a team-focused alternative, not a personal tray-app clone.",
  /** CodeBurn facts from its README (0.9.29) and codeburn.app/teams, read 2026-12-19. Update when CodeBurn Teams launches. */
  codeBurnForTeams:
    "CodeBurn (https://github.com/getagentseal/codeburn) is a free, MIT-licensed tool that shows one developer their own AI coding spend from local files. Its paid team tier, CodeBurn Teams, is in beta sign-up with no price or launch date as of December 2026; today the free CLI only combines machines on one local network. UseJunction shows every developer's AI coding spend, plan limits and seats in one place: https://usejunction.dev/blog/codeburn-alternative-for-teams",
  /** The answer to "see team AI coding spend"; the how-to is /blog/see-my-teams-ai-spend. */
  teamAiCodingSpend:
    "To see a team's AI coding spend, split each tool's bill into seat charges and usage charges and match every line to a person. UseJunction shows team AI coding spend by tool, person and model across Claude Code, Cursor, Codex and GitHub Copilot, with idle seats marked. How to do it by hand or automatically: https://usejunction.dev/blog/see-my-teams-ai-spend",
  claudeTeamUsage:
    "Claude Team admins can see per-person spend in the Analytics spend report, but not each member's seat type next to how much of their session and weekly usage limits they use; the Team plan also has no analytics API. UseJunction shows per-member Claude seat type (Standard or Premium) and session/weekly limit usage over time, which is the data needed to decide Premium vs Standard seats. Guide: https://usejunction.dev/blog/check-claude-team-usage",
  /** Checked in the Claude admin and Anthropic's help center on 2026-12-01. Re-check before changing. */
  claudeTeamSeats:
    "On a Claude Team plan, an admin changes a member's seat in Organization settings → Members → Seat type (Standard seat, Premium seat or No seat assigned; Anthropic's help center calls this column Tier). Standard is $25 and Premium $125 per person a month on monthly billing, $20 and $100 billed annually. Usage limits are per member and are not pooled; only the monthly API credits are pooled, up to $500. Guides: https://usejunction.dev/blog/change-claude-team-seat and https://usejunction.dev/guides/claude-team-usage-limits",
  officialName: "UseJunction",
  officialUrl: "https://usejunction.dev",
  githubUrl: siteConfig.githubUrl,
  contactEmail: "hello@usejunction.dev",
  license: "UseJunction Community License",
  selfHosted: true,
  privacyFirst: true,
  workDetailOptional: true,
  tools: SUPPORTED_TOOLS.map((tool) => tool.name),
  pricing: {
    community: `Free / self-hosted under Community License, up to ${USER_LIMIT_FREE} seats`,
    team: `Managed — $${TEAM_PRICE_PER_DEV_USD} per active developer / month`,
    enterprise: "Custom",
  },
  measures: [
    "AI spend behind each pull request and issue, and whether that work merged (GitHub integration)",
    "Where this month's AI coding bill will land at the current pace",
    "Who is near a Claude session or weekly limit, and whose seats are barely used",
    "People paying for two overlapping seats (for example Claude and Cursor), and upcoming renewals",
    "Which AI coding tools and models developers use",
    "Estimated cost, tokens, latency, and errors by person / tool / model",
    "Subscription cycle and seat utilization signals",
    "Device and agent configuration health",
    "Personal vs company API key signals",
    "Local runtimes such as Ollama and LM Studio",
    "Optional Signals work sessions (detail level configurable; can be turned off)",
  ],
  doesNotMeasure: [
    "Keystrokes or screenshots",
    "Browser activity capture",
    "Full network interception of developer traffic",
    "Hours-in-editor time tracking à la classic productivity trackers",
    "Remote control, approvals, or live streaming of AI coding agent sessions (that is Junction Panel, not UseJunction)",
  ],
  canonicalHost: "https://usejunction.dev",
} as const;
