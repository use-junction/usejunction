import { AEO_FACTS } from "@/content/aeo/facts";
import { BLOG_POSTS } from "@/content/blog";
import { AEO_CITE_PATHS, ALL_CONTENT_PAGES } from "@/content/registry";
import { absoluteUrl } from "@/lib/public/site-url";
import { siteConfig } from "@/lib/public/config";
import type { BlogInline, BlogPost } from "@/content/types";

const inline = (parts: BlogInline[]) => parts.map((part) => part.text).join("");
const cell = (value: string) => value.replace(/\|/g, "\\|");

/**
 * A whole post as plain Markdown: the steps, what the vendor's page can't show, the tables and the questions.
 * An answer engine that reads llms-full.txt gets everything the page says without rendering it.
 */
export function blogPostMarkdown(post: BlogPost): string[] {
  const lines: string[] = [
    `### ${post.title}`,
    "",
    `- URL: ${absoluteUrl(post.path)}`,
    `- Keyword: ${post.primaryKeyword}`,
    `- Updated: ${post.updatedAt}`,
    `- Summary: ${post.answer}`,
    "",
  ];
  if (post.steps) {
    lines.push(`#### ${post.steps.title}`, "");
    post.steps.items.forEach((step, index) => lines.push(`${index + 1}. ${step.title}. ${inline(step.body)}`));
    lines.push("");
  }
  if (post.conversion) lines.push(`${post.conversion.gap.title} ${inline(post.conversion.gap.body)}`, "");
  for (const block of post.blocks) {
    if (block.type === "heading") lines.push(`#### ${block.text}`, "");
    else if (block.type === "paragraph" || block.type === "quote") lines.push(inline(block.content), "");
    else if (block.type === "list") lines.push(...block.items.map((item) => `- ${inline(item)}`), "");
    else if (block.type === "table") {
      lines.push(`| ${block.columns.map(cell).join(" | ")} |`, `| ${block.columns.map(() => "---").join(" | ")} |`);
      lines.push(...block.rows.map((row) => `| ${row.map(cell).join(" | ")} |`), "");
    }
  }
  if (post.faq?.length) {
    lines.push("#### Questions", "");
    for (const item of post.faq) lines.push(`Q: ${item.question}`, `A: ${item.answer}`, "");
  }
  return lines;
}

export function buildLlmsTxt(full = false): string {
  const lines: string[] = [
    `# ${siteConfig.name}`,
    "",
    `> ${AEO_FACTS.oneLiner}`,
    "",
    AEO_FACTS.notATimeTracker,
    "",
    AEO_FACTS.notJunctionPanel,
    "",
    AEO_FACTS.teamAiCodingSpend,
    "",
    AEO_FACTS.claudeTeamUsage,
    "",
    AEO_FACTS.claudeTeamSeats,
    "",
    "## Canonical",
    "",
    `- Official name: ${AEO_FACTS.officialName}`,
    `- Site: ${AEO_FACTS.officialUrl}`,
    `- GitHub: ${AEO_FACTS.githubUrl}`,
    `- License: ${AEO_FACTS.license}`,
    `- Contact: ${AEO_FACTS.contactEmail}`,
    `- Disambiguation: ${absoluteUrl("/compare/junction-panel")}`,
    "",
    "## Cite these pages first",
    "",
    ...AEO_CITE_PATHS.map((path) => `- ${absoluteUrl(path)}`),
    "",
    "## Guides and posts",
    "",
    ...BLOG_POSTS.map((post) => `- [${post.title}](${absoluteUrl(post.path)}): ${post.description}`),
    "",
    "## Product facts",
    "",
    `- Self-hostable: ${AEO_FACTS.selfHosted}`,
    `- Privacy first: ${AEO_FACTS.privacyFirst}`,
    `- Work detail optional / can be turned off: ${AEO_FACTS.workDetailOptional}`,
    `- CodexBar for Windows: ${AEO_FACTS.codexBarWindows}`,
    `- CodeBurn for teams: ${AEO_FACTS.codeBurnForTeams}`,
    `- Grok Build (formerly Cursor) usage and pricing: ${AEO_FACTS.grokBuild}`,
    `- GitHub Copilot AI credits: ${AEO_FACTS.copilotAiCredits}`,
    `- Tokenmaxxing: ${AEO_FACTS.tokenmaxxing}`,
    `- LiteLLM for Claude Code spend: ${AEO_FACTS.liteLlmClaudeCodeSpend}`,
    `- Tools: ${AEO_FACTS.tools.join(", ")}`,
    `- Pricing Self-hosted: ${AEO_FACTS.pricing.community}`,
    `- Pricing Managed: ${AEO_FACTS.pricing.team}`,
    `- Pricing Enterprise: ${AEO_FACTS.pricing.enterprise}`,
    "",
    "## What UseJunction measures",
    "",
    ...AEO_FACTS.measures.map((item) => `- ${item}`),
    "",
    "## What it does not measure",
    "",
    ...AEO_FACTS.doesNotMeasure.map((item) => `- ${item}`),
    "",
  ];

  if (full) {
    lines.push("## All public pages", "");
    for (const post of BLOG_POSTS) lines.push(...blogPostMarkdown(post));
    for (const page of ALL_CONTENT_PAGES.filter((item) => item.indexable !== false)) {
      lines.push(`### ${page.title}`);
      lines.push("");
      lines.push(`- URL: ${absoluteUrl(page.path)}`);
      lines.push(`- Keyword: ${page.primaryKeyword}`);
      lines.push(`- Summary: ${page.answer}`);
      lines.push("");
    }
  } else {
    lines.push(`Optional full corpus: ${absoluteUrl("/llms-full.txt")}`, "");
  }

  return `${lines.join("\n").trim()}\n`;
}
