// Renders each resource's Open Graph image (1200x630): the post's title over one of its own screenshots.
// Run after scripts/frame-screenshots.mjs, since it reads the framed screenshots from public/blog/<slug>/.
// (Replaces the old poster covers: every share image is now the post title over a real screenshot.)
//
//   node scripts/render-social-cards.mjs            # every post
//   node scripts/render-social-cards.mjs claude     # posts whose slug contains "claude"

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const root = new URL("..", import.meta.url).pathname;
const outRoot = join(root, "public", "blog");

// Keep titles short enough for two lines. `shot` is a file in public/blog/<from or slug>/.
const CARDS = [
  { slug: "check-claude-team-usage", title: "How to check your team’s usage in Claude Admin", shot: "usejunction-limits" },
  { slug: "claude-for-startups-team-seats", title: "What to track in your free Claude Team year", from: "check-claude-team-usage", shot: "analytics-overview" },
  { slug: "change-claude-team-seat", title: "How to change your team seat in Claude Admin", shot: "members-seat-type" },
  { slug: "claude-for-startups-seat-setup", title: "Got into Claude for Startups? Set up your Team seats", shot: "billing-social" },
  { slug: "claude-premium-vs-standard-seat", title: "Claude Premium or Standard: which seat each person needs", from: "check-claude-team-usage", shot: "usejunction-limits" },
  { slug: "claude-team-usage-limits", title: "Claude Team usage limits, and how to see everyone’s", from: "check-claude-team-usage", shot: "usejunction-limits" },
  { slug: "claude-enterprise-analytics-api", title: "Claude Analytics API: who gets it, and what Team can use", from: "check-claude-team-usage", shot: "claude-code-export" },
  { slug: "codexbar-for-teams", title: "CodexBar for teams: every developer’s limits", shot: "limits" },
  { slug: "claude-usage-tracker", title: "Claude usage tracker: tokens, limits and resets", shot: "cli" },
  { slug: "claude-usage-credits", title: "Claude usage credits, explained", from: "check-claude-team-usage", shot: "usejunction-limits" },
  { slug: "when-does-claude-usage-reset", title: "When does Claude usage reset?", from: "check-claude-team-usage", shot: "usejunction-limits" },
  { slug: "check-codex-usage-limits", title: "How to check Codex usage and limits", shot: "codex" },
  { slug: "claude-code-cost-usage-team", title: "Claude Code cost and usage for a team", from: "check-claude-team-usage", shot: "usejunction-limits" },
  { slug: "codeburn-alternative-for-teams", title: "CodeBurn for teams: see every developer’s AI spend", shot: "work" },
  { slug: "see-plan-usage-and-waste", title: "How to see AI coding plan usage and seat waste", shot: "overview" },
  { slug: "see-team-ai-coding-usage", title: "See your team’s AI coding tool usage", shot: "usage" },
  { slug: "see-my-teams-ai-spend", title: "How to see your team’s AI spend", shot: "cost" },
  { slug: "ai-coding-observability-vs-jellyfish-dx-linearb", title: "Cursor seat waste: UseJunction vs Jellyfish, DX and LinearB", shot: "overview" },
  { slug: "personal-vs-company-api-keys", title: "Find personal accounts on your team’s AI coding tools", shot: "tool-accounts" },
  { slug: "what-is-ai-coding-observability", title: "What is AI coding observability?", shot: "overview" },
  { slug: "open-source-wakatime-alternative-for-ai-coding", title: "An open-source WakaTime alternative for AI coding", shot: "usage" },
  { slug: "grok-build-usage-limits", title: "How to check Grok Build usage and limits", shot: "limits" },
  { slug: "copilot-ai-credits", title: "GitHub Copilot AI credits explained", shot: "cost" },
  { slug: "what-is-tokenmaxxing", title: "What is tokenmaxxing? And what to measure instead", from: "codeburn-alternative-for-teams", shot: "work" },
  { slug: "grok-build-vs-claude-code-vs-codex-pricing", title: "Grok Build vs Claude Code vs Codex: what each costs a team", from: "check-claude-team-usage", shot: "usejunction-limits" },
  { slug: "codexbar-for-windows", title: "CodexBar for Windows: what works today", from: "codexbar-for-teams", shot: "limits" },
  { slug: "litellm-alternative-claude-code-spend", title: "A LiteLLM alternative for Claude Code spend", from: "codexbar-for-teams", shot: "people" },
];

const C = { paper: "#f3f2ea", ink: "#111210", line: "#c9c8bd" };

const html = (title, image) => `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1200px; height: 630px; overflow: hidden; background: ${C.paper}; font-family: "Avenir Next", Helvetica, sans-serif; color: ${C.ink}; position: relative; }
  h1 { position: absolute; left: 64px; top: 56px; width: 1000px; font-weight: 600; font-size: 56px; line-height: 1.08; letter-spacing: -1.2px; }
  .shot { position: absolute; left: 64px; right: 64px; top: 214px; bottom: -2px; border: 1px solid ${C.line}; border-bottom: 0; border-radius: 6px 6px 0 0; overflow: hidden; background: #fff; box-shadow: 0 -8px 40px rgba(17,18,16,0.08); }
  .shot img { width: 100%; display: block; }
</style></head><body><h1>${title}</h1><div class="shot"><img src="${image}"></div></body></html>`;

const filter = process.argv[2];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

for (const card of CARDS.filter((item) => !filter || item.slug.includes(filter))) {
  const file = join(outRoot, card.from ?? card.slug, `${card.shot}.webp`);
  const image = `data:image/webp;base64,${readFileSync(file).toString("base64")}`;
  await page.setContent(html(card.title, image), { waitUntil: "load" });
  await page.screenshot({ path: join(outRoot, card.slug, "social.png") });
  console.log(`rendered ${card.slug}/social.png`);
}

await browser.close();
