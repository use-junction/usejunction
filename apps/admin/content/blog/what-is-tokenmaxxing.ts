import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "what-is-tokenmaxxing";

// Every claim is from a published article, read 2026-12-19. Company cases are attributed to the outlet that reported them.
//   IBM Think, 2026-09-01                 ibm.com/think/topics/tokenmaxxing (the definition quoted in step 1)
//   NYT, Kevin Roose, 2026-03-20          read in The Star's reprint of 2026-03-28 ("an expensive new status game")
//   Fortune, 2026-04-09                   Meta's employee-built "Claudeonomics" board, top 250 users, taken down two days after The Information's report
//   Fortune, 2026-05-12 (relaying the FT) Amazon staff ran AI on trivial tasks to climb a usage leaderboard; Amazon said it would not count in reviews
//   Jellyfish, 2026-04-15                 12,000 developers, 200 companies: about 10x the tokens for 2x the throughput; $0.28 to $89.32 per merged PR
//   404 Media, 2026-08-04 (headline)      Microsoft: "Tokenmaxxing is not what we are optimizing for"
//   Bloomberg via Simon Willison, 2026-06-03   Uber caps spend at $1,500 a month per tool
//   Fortune, Jeremy Kahn, 2026-05-28      "Tokenmaxxing is over"
//   LeadDev, 2026-08-17                   58% of organisations measure AI impact by tokens, 19% rate it effective
// The Tokscale figure is the top row of tokscale.ai on 2026-12-19, with builder names blurred. It moves daily.
// Search queries (Google autocomplete, 2026-12-19): "what is tokenmaxxing", "tokenmaxxing meaning", "tokenmaxxing
// leaderboard", "meta tokenmaxxing leaderboard", "tokenmaxxing amazon", "tokenmaxxing is over", "claude code leaderboard".
const images = {
  tokscale: shot(
    slug,
    "tokscale",
    "The public leaderboard on tokscale.ai on 19 December 2026, names blurred: the top five builders by tokens in 30 days, from 1.5 trillion tokens and an estimated $377.3K down to 829.1 billion",
    568,
    302,
  ),
  work: shot(
    "codeburn-alternative-for-teams",
    "work",
    "UseJunction Work page for Northwind Labs, an example team: $1,109.01 of AI spend in 90 days by repository, with $788.02 on merged work, $149.53 open and $171.46 on work that is not moving",
    752,
    235,
  ),
};

export const WHAT_IS_TOKENMAXXING_POST: BlogPost = {
  slug,
  path: "/blog/what-is-tokenmaxxing",
  title: "What Is Tokenmaxxing? Why a Token Leaderboard Is the Wrong Team Metric",
  seoTitle: "What Is Tokenmaxxing? Meaning, Leaderboards, What to Track",
  description:
    "Tokenmaxxing means pushing AI token use as high as it goes. What happened at the companies that ranked it, and what a team should measure instead.",
  answer:
    "Tokenmaxxing is using as many AI tokens as possible, usually because a company ranks, rewards or watches token use. IBM defines it as “incentivizing employees to maximize their AI token usage”. In 2026, Fortune reported internal token leaderboards at Meta and Amazon and staff running AI on trivial tasks to climb them. Jellyfish studied 12,000 developers and found the heaviest users burned about ten times the tokens for twice the pull requests. A token count shows how much was used, not what it produced. Teams get further watching plan use per person, seats nobody uses, and spend on merged against stalled work.",
  takeaways: [
    "Tokenmaxxing is maximising AI token use because it is ranked, rewarded or watched.",
    "Reported leaderboards at Meta and Amazon were gamed, then taken down.",
    "Jellyfish found about 10x the tokens bought 2x the pull requests. Measure what the spend produced.",
  ],
  primaryKeyword: "tokenmaxxing",
  secondaryKeywords: [
    "what is tokenmaxxing",
    "tokenmaxxing meaning",
    "tokenmaxxing leaderboard",
    "meta tokenmaxxing leaderboard",
    "amazon tokenmaxxing",
    "tokenmaxxing is over",
    "claude code leaderboard",
    "token leaderboard",
  ],
  topics: ["Tokenmaxxing", "AI spend", "Engineering metrics"],
  defines: {
    term: "Tokenmaxxing",
    definition: "Tokenmaxxing is using as many AI tokens as possible, usually because a company ranks, rewards or watches token use.",
  },
  sources: [
    { name: "IBM Think: What is tokenmaxxing?", url: "https://www.ibm.com/think/topics/tokenmaxxing" },
    { name: "Fortune: Meta’s employee AI token dashboard", url: "https://fortune.com/2026/04/09/meta-killed-employee-ai-token-dashboard/" },
    { name: "Fortune: Amazon and tokenmaxxing", url: "https://fortune.com/2026/05/12/amazon-tokenmaxxing-claude-ai-capex-meta-gil-luria/" },
    { name: "Fortune: Tokenmaxxing is dead", url: "https://fortune.com/2026/05/28/tokenmaxxing-is-dead-companies-didnt-get-the-roi-from-ai-they-wanted-to-see/" },
    { name: "Jellyfish: Is tokenmaxxing cost-effective?", url: "https://jellyfish.co/blog/is-tokenmaxxing-cost-effective-new-data-from-jellyfish-explains/" },
    { name: "404 Media: Microsoft tells engineers tokenmaxxing is not what we are optimizing for", url: "https://www.404media.co/microsoft-tells-engineers-tokenmaxxing-is-not-what-we-are-optimizing-for/" },
    { name: "Simon Willison: Uber caps usage", url: "https://simonwillison.net/2026/jun/3/uber-caps-usage/" },
    { name: "LeadDev: The tokenmaxxing hype didn’t last long", url: "https://leaddev.com/reporting/the-tokenmaxxing-hype-didnt-last-long" },
    { name: "Tokscale leaderboard", url: "https://tokscale.ai/" },
  ],
  publishedAt: "2026-12-19",
  updatedAt: "2026-12-19",
  readingMinutes: 3,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.tokscale,
  socialImage: socialImage(slug, "What is tokenmaxxing? And what to measure instead"),
  card: cardImage(slug, "AI spend on merged, open and stalled work"),
  relatedPaths: ["/blog/codeburn-alternative-for-teams", "/guides/see-plan-usage-and-waste", "/blog/see-my-teams-ai-spend", "/blog/what-is-ai-coding-observability"],
  steps: {
    title: "What is tokenmaxxing?",
    items: [
      {
        id: "meaning",
        title: "It means maximising token use",
        body: [text("IBM defines it as “incentivizing employees to maximize their AI token usage”. The New York Times called it “an expensive new status game” in March 2026.")],
      },
      {
        id: "leaderboards",
        title: "Leaderboards made it a game",
        body: [text("Public boards rank developers by tokens. The top account on Tokscale shows "), text("1.5 trillion tokens", true), text(" in 30 days, about $377,000 at API prices.")],
        image: images.tokscale,
      },
      {
        id: "gamed",
        title: "People gamed them",
        body: [text("Fortune reported Amazon staff running AI on trivial tasks to climb an internal board, and a Meta board taken down two days after it became public.")],
      },
      {
        id: "output",
        title: "More tokens did not ship more",
        body: [text("Jellyfish studied 12,000 developers. The heaviest users burned about "), text("10x the tokens for 2x the pull requests", true), text(". Cost per merged pull request ran from $0.28 to $89.32.")],
      },
      {
        id: "backed-off",
        title: "Companies backed off",
        body: [text("404 Media reported a Microsoft memo saying “Tokenmaxxing is not what we are optimizing for”. Bloomberg reported Uber capping spend at $1,500 a person per tool.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "A leaderboard counts tokens. It can’t say what they bought.",
      body: [text("This example team spent $1,109 in 90 days, and $171 of it went to work that stopped moving. UseJunction matches each person’s spend to pull requests.")],
      image: images.work,
    },
    team: signUp("See what my team’s spend shipped"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See what the tokens bought.",
    primary: { label: "See what my team’s spend shipped", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "What to measure instead of tokens" },
    {
      type: "table",
      caption: "What to measure instead of a token leaderboard",
      captionHidden: true,
      columns: ["Instead of", "Watch", "It tells you"],
      rows: [
        ["Tokens per person", "How much of their plan limit each person uses", "Who needs a bigger seat, and who a smaller one"],
        ["Total tokens", "Seats nobody used in 30 days", "Money you can stop paying"],
        ["Top spender", "Spend on merged, open and stalled pull requests", "What the spend produced"],
      ],
    },
  ],
  faq: [
    {
      question: "What does tokenmaxxing mean?",
      answer: "Tokenmaxxing means using as many AI tokens as possible, usually because usage is ranked, rewarded or watched by managers. The word spread in early 2026.",
    },
    {
      question: "What is a tokenmaxxing leaderboard?",
      answer: "A tokenmaxxing leaderboard ranks people by the AI tokens they used. Tokscale runs a public one. Fortune reported internal ones at Meta and Amazon.",
    },
    {
      question: "What was the Meta tokenmaxxing leaderboard?",
      answer:
        "Fortune, citing The Information, reported an employee-built board called Claudeonomics that ranked Meta’s top 250 token users. It was taken down two days after the report, in April 2026.",
    },
    {
      question: "What happened with tokenmaxxing at Amazon?",
      answer:
        "The Financial Times reported, and Fortune relayed in May 2026, that Amazon staff ran an internal AI tool on trivial tasks to climb a usage leaderboard. Amazon said usage would not count in performance reviews.",
    },
    {
      question: "Is tokenmaxxing over?",
      answer:
        "Fortune declared tokenmaxxing over in May 2026, arguing token counts never measured return. LeadDev reported in August that 58% of organisations still measure AI impact by tokens, and 19% rate that effective.",
    },
    {
      question: "What should a team measure instead of tokens?",
      answer: "Measure what the AI spend produced. Jellyfish uses cost per merged pull request. Beside it, watch how much of each plan people use and which seats sit idle.",
    },
  ],
};
