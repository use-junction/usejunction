import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "claude-for-startups-team-seats";

const images = {
  overview: shot(
    "check-claude-team-usage",
    "analytics-overview",
    "Claude Analytics overview on a Team plan: 3 weekly active members out of 4 seats, an active members chart, and a Members table with chats per person",
    752,
    526,
  ),
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction's Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const CLAUDE_FOR_STARTUPS_TEAM_SEATS_POST: BlogPost = {
  slug,
  path: "/blog/claude-for-startups-team-seats",
  title: "Got Into Claude for Startups? What to Track Before Your Free Team Year Ends",
  seoTitle: "Claude for Startups: Free Team Year, Credits, What to Track",
  description:
    "Claude for Startups gives a free year of Claude Team, shown as $625 off each invoice, plus API credits. What to check at month 3, 6 and 11 before you pay.",
  answer:
    "If your startup got a free year of Claude Team through the Claude for Startups program, check three times. At month 3, open Analytics and compare active members to seats. At month 6, the $1,000 in API credits expire, so check what’s left in the Claude Console. At month 11, pick each person’s seat for renewal: Premium if they hit the weekly limit most weeks, Standard if they don’t, and no seat if they barely use it. Claude’s Team admin doesn’t show how close each person gets to their limit, so you need another way to see that before month 11.",
  takeaways: [
    "The October 2026 offer was a free year of Claude Team with up to five Premium seats, plus $1,000 in API credits that expire after six months.",
    "Check at month 3 (quiet seats), month 6 (credits expire) and month 11 (pick each seat before you pay).",
    "Weekly limit hits decide Premium or Standard, and Claude’s Team admin doesn’t show them.",
  ],
  primaryKeyword: "claude for startups team plan",
  secondaryKeywords: [
    "claude for startups",
    "claude startup program",
    "claude for startups benefits",
    "claude startup program 1 year free",
    "claude for startups program",
    "claude for startups credits",
    "claude for startups free team",
    "claude startup program premium seats",
  ],
  topics: ["Claude", "Claude Team", "Startups", "Seat utilization"],
  publishedAt: "2026-10-20",
  updatedAt: "2026-12-01",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.limits,
  socialImage: socialImage(slug, "Claude for Startups: what to track during your free Team year"),
  card: cardImage(slug, "Claude Analytics: weekly active members against seats"),
  relatedPaths: [
    "/blog/claude-for-startups-seat-setup",
    "/guides/claude-premium-vs-standard-seat",
    "/blog/check-claude-team-usage",
    "/guides/claude-team-usage-limits",
  ],
  steps: {
    title: "What to check, and when",
    items: [
      {
        id: "month-3",
        title: "Month 3: find the quiet seats",
        body: [text("Open "), text("Analytics", true), text(". Compare weekly active members to seats. A seat nobody touched for a month is one you won’t pay for later.")],
        image: images.overview,
      },
      {
        id: "month-6",
        title: "Month 6: the API credits expire",
        body: [text("Check "), text("Usage", true), text(" in the Claude Console. Spend what’s left on something worth testing, or plan to pay for API use from here.")],
      },
      {
        id: "month-11",
        title: "Month 11: pick each person’s seat",
        body: [text("Premium", true), text(" if they hit the weekly limit most weeks. "), text("Standard", true), text(" if they don’t. No seat if they barely use it.")],
      },
      {
        id: "personal-plans",
        title: "Any month: ask about personal plans",
        body: [text("Someone on their own Max plan doesn’t show up in your org at all. They may be the person who needs Premium most.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "The admin can’t tell you who hits the weekly limit.",
      body: [text("That’s the number month 11 turns on. Same team in UseJunction: Priya is at 97% of her weekly limit. Elena is at 6%.")],
      image: images.limits,
    },
    team: signUp("Track my free year"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Know who needs Premium before you start paying.",
    primary: { label: "Track my free year", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "What the program gave you" },
    {
      type: "table",
      caption: "What the October 2026 Claude for Startups offer included",
      captionHidden: true,
      columns: ["", "What you got"],
      rows: [
        ["Claude Team", "Free for a year, up to five Premium seats, for organizations new to Team. In Billing it shows as $625 off each invoice."],
        ["API credits", "$1,000, expiring six months after they’re granted"],
        ["Monthly Team API credits", "Any Team plan: $20 per Standard seat and $100 per Premium, pooled up to $500. Claim them in Billing."],
        ["Applications", "Closed. The current cohort is full."],
      ],
    },
    { type: "heading", text: "Which seat at renewal" },
    {
      type: "table",
      caption: "Which seat to keep for each person at renewal, by what you see during the free year",
      captionHidden: true,
      columns: ["What you see", "Seat"],
      rows: [
        ["Hits the weekly limit most weeks", "Premium"],
        ["Hits the 5-hour limit, not the weekly one", "Standard"],
        ["Uses under half the weekly allowance", "Standard"],
        ["Hasn’t used Claude in a month", "No seat"],
      ],
    },
  ],
  faq: [
    {
      question: "What does the Claude for Startups program include?",
      answer: "The October 2026 offer was a free year of Claude Team for up to five Premium seats, shown in Billing as $625 off each invoice, plus $1,000 in API credits that expire after six months, partner perks and office hours.",
    },
    {
      question: "What happens when the free Claude Team year ends?",
      answer: "You start paying for the seats you keep. Move light users to Standard and remove seats nobody uses before that date.",
    },
    {
      question: "Do the startup API credits work on AWS or Google Cloud?",
      answer: "No. Only on the first-party Claude API, through the Claude Console.",
    },
  ],
};
