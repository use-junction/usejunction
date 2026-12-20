# SEO / AEO measurement checklist

Operational checklist after shipping the on-site SEO + AEO system. Not automated CI—run after each production deploy that changes public URLs.

## Brand collision (critical)

Search engines and LLMs often collapse **UseJunction** into **Junction Panel** because both use “Junction” and talk about Claude Code / Codex. Evidence of failure: answering `usejunction.dev` with Junction Panel Free/Core/Switchboard pricing, or claiming a redirect.

**Canonical entity facts (keep these consistent everywhere):**

- Official name: **UseJunction**
- Official URL: **https://usejunction.dev**
- Not: Junction Panel / https://junctionpanel.dev
- Disambiguation page: https://usejunction.dev/compare/junction-panel
- Machine-readable: https://usejunction.dev/llms.txt

Never brand publicly as bare “Junction.”

## One-time setup

1. Confirm canonical host is `https://usejunction.dev` (`www.usejunction.dev` redirects to the apex). The `.com` redirect only becomes active after that domain points to this deployment.
2. Set env vars in production:
  - `GOOGLE_SITE_VERIFICATION` (from GSC), `BING_SITE_VERIFICATION` (from Bing) — rendered as meta tags
  - `NEXT_PUBLIC_TWITTER_HANDLE` only when it points to a product account you control
  - `INDEXNOW_KEY` (any 8+ char string / UUID)
3. Google Search Console — property for `usejunction.dev`
  - Submit `https://usejunction.dev/sitemap.xml`
  - Request indexing for `/`, `/compare/junction-panel`, `/llms.txt`, priority solutions/guides
  - After a homepage brand/title change, inspect `/`, confirm Google's selected canonical is `https://usejunction.dev/`, and request indexing once. Repeated requests do not speed up recrawling.
4. Bing Webmaster Tools — import from GSC or submit the same sitemap
5. IndexNow — after each deploy that changes public URLs, ping:
  - `curl -X POST "https://usejunction.dev/api/indexnow?key=$INDEXNOW_KEY"`
  - Confirm `https://usejunction.dev/indexnow-key.txt` returns the key
6. Verify fetch:
  - `/` returns `200` to both a normal browser user agent and Googlebot
  - Raw homepage HTML contains exactly one `<title>`: `UseJunction — AI Coding Spend & Usage for Claude, Cursor & Codex`
  - `/` declares `https://usejunction.dev/` as canonical and does not emit a `noindex` meta tag or header
  - `/robots.txt` disallows `/dashboard`, `/api/`, auth routes
  - `/robots.txt` has a second group that names the answer-engine crawlers (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended and others in `app/robots.ts`) with the same allow and disallow lists
  - `/llms.txt` has a "Guides and posts" list with every post as `[title](url): description`
  - `/llms-full.txt` carries each post whole: steps, tables and questions
  - A post's page source has `BlogPosting`, `FAQPage` and `HowTo` JSON-LD. Posts with `sources` add `citation`; a "what is X" post with `defines` has `about` as a `DefinedTerm`
  - `/sitemap.xml` lists all public guides/compare/for/blog hubs (includes `/compare/junction-panel`)
  - `/manifest.webmanifest` returns JSON
  - `/llms.txt` and `/llms-full.txt` return plain text and include the Junction Panel disambiguation line
  - `/blog/rss.xml` returns the blog feed
7. Share a homepage URL in Slack/iMessage and confirm large OG image renders

## Citation sprint (do this once indexing is requested)

Answer engines need **external** co-occurrence of brand + URL. Ship 10–20 mentions that include the exact string `https://usejunction.dev`:

- GitHub README (already disambiguates)
- Product Hunt / Launch HN / Reddit (r/devops, r/cursor, r/ClaudeAI) with the compare link
- Short X/LinkedIn posts: “UseJunction ≠ Junction Panel”
- Changelog / release notes linking homepage + `/compare/junction-panel`

Without citations, on-site schema alone will not beat Junction Panel’s entity dominance.

## What a new post needs for answer engines

Set on the post object; `tests/competitor-search-posts-seo.test.ts` shows each one checked.

- `software`: each product the post is about, with its own site and, where one exists, its Wikipedia page in `sameAs`.
- `sources`: the vendor pages or articles the facts were read from. They go out as `citation` in JSON-LD only; the page shows no sources line.
- `defines`: for a "what is X" post, the term and a one-sentence definition that stands alone.
- FAQ answers that name their subject, so one answer can be quoted without its question ("CodexBar has a Linux desktop app", not "There is a Linux desktop app").
- One line in `content/aeo/facts.ts` and `lib/public/llms-txt.ts` when the post answers a question people ask an assistant, with the post's own numbers and its URL.
- After the deploy: the IndexNow ping above, so Bing (which ChatGPT search and Copilot read) picks the URL up the same day.

## Monthly AEO probe list

Run each query in Google (AI Overview if shown), Bing Copilot, Perplexity, Gemini, and ChatGPT (with browsing if available). Record whether UseJunction is cited or linked.


| Query                                          | Target URL                                                                    |
| ---------------------------------------------- | ----------------------------------------------------------------------------- |
| usejunction.dev                                | `/`, `/compare/junction-panel`, `/llms.txt`                                   |
| UseJunction vs Junction Panel                  | `/compare/junction-panel`                                                     |
| is usejunction the same as junctionpanel       | `/compare/junction-panel`                                                     |
| open source wakatime alternative               | `/resources/observability/open-source-wakatime-alternative-for-ai-coding`, `/compare/wakatime` |
| how to see Cursor plan usage for my team       | `/resources/usage/see-plan-usage-and-waste`, `/for/cursor`, `/compare/engineering-intelligence` |
| what is AI coding observability                | `/resources/observability/what-is-ai-coding-observability`, `/`                                  |
| are we wasting Cursor Pro seats                | `/resources/usage/see-plan-usage-and-waste`, `/resources/spend/ai-coding-observability-vs-jellyfish-dx-linearb` |
| see team AI coding spend                       | `/blog/see-my-teams-ai-spend`, `/solutions/ai-coding-spend-management`          |
| track AI coding spend per developer            | `/blog/see-my-teams-ai-spend`                                                  |
| AI coding spend dashboard                      | `/solutions/ai-coding-spend-management`, `/blog/see-my-teams-ai-spend`          |
| see my team's AI coding insights               | `/resources/usage/see-team-ai-coding-usage`                                            |
| see my teams ai usage                          | `/guides/see-team-ai-coding-usage` (page 1 on 2026-12-04: Microsoft Teams pages, Reddit, NordLayer, Forcepoint) |
| AI coding observability vs Jellyfish DX LinearB | `/compare/engineering-intelligence`, `/resources/spend/ai-coding-observability-vs-jellyfish-dx-linearb` |
| Cursor seat utilization team                   | `/for/cursor`, `/resources/usage/see-plan-usage-and-waste`                             |
| AI coding observability open source            | `/`                                                                           |
| Cursor Claude Code usage dashboard self-hosted | `/for/cursor`, `/for/claude-code`                                             |
| personal API key detection AI coding tools     | `/resources/spend/personal-vs-company-api-keys`                                        |
| UseJunction vs Helicone                        | `/compare/helicone`                                                           |
| codeburn alternative                           | `/blog/codeburn-alternative-for-teams`                                                           |
| is there a codeburn for teams                  | `/blog/codeburn-alternative-for-teams` (the phrase has no measurable search volume, 2026-12-17; the post is for comparison readers and answer engines) |
| is codeburn free                               | `/blog/codeburn-alternative-for-teams` (FAQ)                                  |
| codeburn teams                                 | `/blog/codeburn-alternative-for-teams`, `/llms.txt`                           |
| claude code team usage                         | `/guides/see-team-ai-coding-usage`                                            |
| codex team usage                               | `/guides/see-team-ai-coding-usage`                                            |
| claude code spend                              | `/guides/see-team-ai-coding-usage`, `/blog/codeburn-alternative-for-teams`                       |
| grok build usage                               | `/guides/grok-build-usage-limits` (about 280–430 searches a month and rising, Google Trends 2026-12-19) |
| grok build usage dashboard                     | `/guides/grok-build-usage-limits` (FAQ) |
| is grok build the same as cursor               | `/guides/grok-build-usage-limits` (FAQ), `/llms.txt` |
| grok build vs claude code                      | `/blog/grok-build-vs-claude-code-vs-codex-pricing` |
| grok build pricing                             | `/blog/grok-build-vs-claude-code-vs-codex-pricing` (FAQ) |
| copilot ai credits                             | `/guides/copilot-ai-credits` (about 2,900–4,400 a month, 2026-12-19) |
| copilot ai credits to dollars                  | `/guides/copilot-ai-credits` (FAQ) |
| what is tokenmaxxing                           | `/blog/what-is-tokenmaxxing`, `/llms.txt` |
| tokenmaxxing leaderboard                       | `/blog/what-is-tokenmaxxing` (FAQ) |
| codexbar windows                               | `/blog/codexbar-for-windows` (the homepage stays the page for CodexBar for Windows *team* searches) |
| codexbar alternatives                          | `/blog/codexbar-for-windows` (FAQ), `/blog/codexbar-for-teams` |
| litellm alternative                            | `/blog/litellm-alternative-claude-code-spend` (most searchers build apps; the post is for teams that only need to see spend) |



## Ranking / GSC watchlist

- Brand: `usejunction`, `use junction`, `usejunction.dev` (must not SERP to junctionpanel.dev)
- Disambiguation: `UseJunction vs Junction Panel`, `usejunction.dev redirect`
- Cluster A: `AI coding observability`, `open source AI coding analytics`
- Cluster B: `Cursor seat utilization`, `Claude Code plan usage`, `are we wasting Cursor Pro seats`
- Cluster E: `see team AI coding spend`, `track AI coding spend per developer`, `AI coding spend dashboard` (how-to owner: `/blog/see-my-teams-ai-spend`; product owner: `/solutions/ai-coding-spend-management`)
- Cluster C: `open source wakatime alternative`, `team coding insights AI`
- Cluster D: `AI coding observability vs Jellyfish`, `engineering intelligence comparison`
- Cluster F (vendor changes, sized 2026-12-19): `grok build usage`, `grok build usage limits`, `grok build vs claude code`, `copilot ai credits`, `tokenmaxxing`, `codexbar windows`, `litellm alternative`

After a homepage brand/title release, record checks at 2, 7, 14, and 28 days:

- GSC URL Inspection reports a crawl after the release and selects `https://usejunction.dev/` as canonical.
- `site:usejunction.dev` shows the homepage with the configured UseJunction title instead of a tool-logo name.
- `usejunction` reaches page one, with top-three organic placement as the 28-day target.
- If the title remains wrong after a post-release crawl, inspect Google's rendered HTML and inbound anchor text. If the title is correct but ranking is weak, continue earning exact-brand citations instead of changing healthy crawl directives.



## Search Console baseline (3 months to 2026-12-01, web search)

Read from Search Console on 2026-12-01. Compare against this after each release that touches the posts.

| Page | Clicks | Impressions |
| --- | --- | --- |
| `/blog/check-claude-team-usage` | 97 | 9,784 |
| `/guides/claude-premium-vs-standard-seat` | 37 | 2,588 |
| `/` | 9 | 381 |
| `/guides/claude-enterprise-analytics-api` | 6 | 372 |
| `/blog/codexbar-for-teams` | 1 | 39 |
| `/blog/claude-for-startups-team-seats` | 0 | 237 |

Last 28 days, all search types: 130 clicks, 11.5K impressions, 19 clicks from image search.

Queries with impressions and no clicks, and where each is now answered:

| Query | Impressions | Answered in |
| --- | --- | --- |
| claude pooled usage | 54 | `/guides/claude-team-usage-limits`, section "Is Claude Team usage pooled?" |
| claude analytics api | 51 | `/guides/claude-enterprise-analytics-api` (title and description unchanged; see below) |
| can admins see my claude code prompts | 32 | `/blog/check-claude-team-usage`, section "Can admins see my Claude Code prompts?" |
| claude team see usage by user | 32 | `/blog/check-claude-team-usage`, "How do I see usage per person?" |
| monitoring ai coding | 27 | `/blog/what-is-ai-coding-observability` (description) |

Rules these numbers led to:

- The Claude posts bring nearly all search clicks. New posts go there first.
- Four pages keep their live title, description and FAQ list (`tests/seo-live-pages.test.ts`, `tests/components/blog-claude-usage-post.test.tsx`). Add sections to them; don't rewrite what they rank with.
- Every other post has a `seoTitle` of 60 characters or fewer and a description of 160 or fewer, so Google shows both whole.
- Post screenshots are in `sitemap.xml` as images.

## Conversion signals

- Organic landings → `/signup`
- Organic → GitHub stars/clones from README links
- Contact form from `/contact` with enterprise intent



## Content cadence

After foundation: 2 guides **or** 1 compare + 1 `/for/`* page per month. Refresh FAQ answer blocks when product copy changes. Keep `/compare/junction-panel` and `llms.txt` disambiguation in sync when competitor messaging shifts.
