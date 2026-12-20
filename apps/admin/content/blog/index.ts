import { AI_CODING_OBSERVABILITY_VS_EI_POST } from "@/content/blog/ai-coding-observability-vs-engineering-intelligence";
import { CHANGE_CLAUDE_TEAM_SEAT_POST } from "@/content/blog/change-claude-team-seat";
import { CHECK_CLAUDE_TEAM_USAGE_POST } from "@/content/blog/check-claude-team-usage";
import { CHECK_CODEX_USAGE_LIMITS_POST } from "@/content/blog/check-codex-usage-limits";
import { CLAUDE_CODE_COST_USAGE_TEAM_POST } from "@/content/blog/claude-code-cost-usage-team";
import { CLAUDE_ENTERPRISE_ANALYTICS_API_POST } from "@/content/blog/claude-enterprise-analytics-api";
import { CLAUDE_FOR_STARTUPS_SEAT_SETUP_POST } from "@/content/blog/claude-for-startups-seat-setup";
import { CLAUDE_FOR_STARTUPS_TEAM_SEATS_POST } from "@/content/blog/claude-for-startups-team-seats";
import { CLAUDE_PREMIUM_VS_STANDARD_SEAT_POST } from "@/content/blog/claude-premium-vs-standard-seat";
import { CLAUDE_TEAM_USAGE_LIMITS_POST } from "@/content/blog/claude-team-usage-limits";
import { CLAUDE_USAGE_CREDITS_POST } from "@/content/blog/claude-usage-credits";
import { CLAUDE_USAGE_TRACKER_POST } from "@/content/blog/claude-usage-tracker";
import { CODEBURN_ALTERNATIVE_FOR_TEAMS_POST } from "@/content/blog/codeburn-alternative-for-teams";
import { CODEXBAR_FOR_TEAMS_POST } from "@/content/blog/codexbar-for-teams";
import { OPEN_SOURCE_WAKATIME_ALTERNATIVE_POST } from "@/content/blog/open-source-wakatime-alternative-for-ai-coding";
import { PERSONAL_VS_COMPANY_API_KEYS_POST } from "@/content/blog/personal-vs-company-api-keys";
import { SEE_MY_TEAMS_AI_SPEND_POST } from "@/content/blog/see-my-teams-ai-spend";
import { SEE_PLAN_USAGE_AND_WASTE_POST } from "@/content/blog/see-plan-usage-and-waste";
import { SEE_TEAM_AI_CODING_USAGE_POST } from "@/content/blog/see-team-ai-coding-usage";
import { AI_CODING_OBSERVABILITY_POST } from "@/content/blog/what-is-ai-coding-observability";
import { WHEN_DOES_CLAUDE_USAGE_RESET_POST } from "@/content/blog/when-does-claude-usage-reset";
import { CODEXBAR_FOR_WINDOWS_POST } from "@/content/blog/codexbar-for-windows";
import { COPILOT_AI_CREDITS_POST } from "@/content/blog/copilot-ai-credits";
import { GROK_BUILD_USAGE_LIMITS_POST } from "@/content/blog/grok-build-usage-limits";
import { GROK_BUILD_VS_CLAUDE_CODE_VS_CODEX_PRICING_POST } from "@/content/blog/grok-build-vs-claude-code-vs-codex-pricing";
import { LITELLM_ALTERNATIVE_CLAUDE_CODE_SPEND_POST } from "@/content/blog/litellm-alternative-claude-code-spend";
import { WHAT_IS_TOKENMAXXING_POST } from "@/content/blog/what-is-tokenmaxxing";
import type { BlogPost } from "@/content/types";

/** Every resource. Each one is built the same way; see content/blog/shared.ts. */
export const BLOG_POSTS: BlogPost[] = [
  CHECK_CLAUDE_TEAM_USAGE_POST,
  CLAUDE_FOR_STARTUPS_TEAM_SEATS_POST,
  CLAUDE_PREMIUM_VS_STANDARD_SEAT_POST,
  CHANGE_CLAUDE_TEAM_SEAT_POST,
  CLAUDE_FOR_STARTUPS_SEAT_SETUP_POST,
  CLAUDE_TEAM_USAGE_LIMITS_POST,
  CLAUDE_ENTERPRISE_ANALYTICS_API_POST,
  CLAUDE_USAGE_TRACKER_POST,
  CLAUDE_USAGE_CREDITS_POST,
  WHEN_DOES_CLAUDE_USAGE_RESET_POST,
  CLAUDE_CODE_COST_USAGE_TEAM_POST,
  CODEXBAR_FOR_TEAMS_POST,
  CHECK_CODEX_USAGE_LIMITS_POST,
  CODEBURN_ALTERNATIVE_FOR_TEAMS_POST,
  SEE_PLAN_USAGE_AND_WASTE_POST,
  SEE_TEAM_AI_CODING_USAGE_POST,
  SEE_MY_TEAMS_AI_SPEND_POST,
  AI_CODING_OBSERVABILITY_VS_EI_POST,
  PERSONAL_VS_COMPANY_API_KEYS_POST,
  AI_CODING_OBSERVABILITY_POST,
  OPEN_SOURCE_WAKATIME_ALTERNATIVE_POST,
  GROK_BUILD_USAGE_LIMITS_POST,
  COPILOT_AI_CREDITS_POST,
  WHAT_IS_TOKENMAXXING_POST,
  GROK_BUILD_VS_CLAUDE_CODE_VS_CODEX_PRICING_POST,
  CODEXBAR_FOR_WINDOWS_POST,
  LITELLM_ALTERNATIVE_CLAUDE_CODE_SPEND_POST,
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
