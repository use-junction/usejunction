import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "claude-for-startups-seat-setup";

// Checked 2026-12-01 in the Billing page of a real Claude for Startups Team org (anonymised to Northwind Labs):
// "Team promo discount applied: $625.00 off each invoice ... runs until October 7, 2027. Full-price billing resumes
// after that." $625 is five Premium seats at the $125 monthly price. That org had 2 Standard + 5 Premium seats
// ($675 at list) and a projected invoice of $50, so the discount comes off the whole invoice, Standard seats included.
// Anthropic's program page doesn't publish seat terms; the "up to five Premium seats" wording is from the October
// 2026 announcement. Search queries (Google autocomplete, 2026-12-01): "claude startup team plan", "claude for
// startups team", "claude startup seat", "claude premium for startups", "claude for startups discount",
// "claude team plan promo", "claude startup program 1 year free", "claude for startups benefits".
const images = {
  billing: shot(
    slug,
    "billing-promo",
    "Claude's Billing page with the Team promo discount banner outlined: $625.00 off each invoice until October 7, 2027, then full-price billing; 6 seats and a projected total of $0",
    752,
    184,
  ),
  addSeats: shot(
    "change-claude-team-seat",
    "add-seats",
    "Claude's Add or change seats form: 5 Standard and 1 Premium seat, the plus button next to Premium outlined, and a cost change of +$125.00 for one more Premium seat",
    520,
    360,
  ),
  members: shot(
    "change-claude-team-seat",
    "members-seat-type",
    "Claude's Organization settings → Members page listing five people with their role and a Seat type dropdown; Priya Natarajan's Standard seat is outlined",
    752,
    348,
  ),
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction's Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const CLAUDE_FOR_STARTUPS_SEAT_SETUP_POST: BlogPost = {
  slug,
  path: "/blog/claude-for-startups-seat-setup",
  title: "Got Into Claude for Startups? How to Set Up Your Team Seats",
  seoTitle: "Claude for Startups Team Plan: How to Set Up Your Seats",
  description:
    "The Claude for Startups free year is $625 off each Team invoice, not five fixed seats. How to split it between Premium and Standard and avoid a bill.",
  answer:
    "If your startup got into Claude for Startups, the free Team year shows up in Organization settings → Billing as a promo discount: $625 off each invoice, the monthly price of five Premium seats. It comes off the whole invoice, so you choose the mix. Five Premium seats cost $625, and so do two Premium and fifteen Standard. Give Premium to the people who hit their weekly limit and Standard to everyone else, set the counts under Organization and access → Manage, and assign them in Members → Seat type. When the discount ends, every seat you still have is billed at full price.",
  takeaways: [
    "The free year is a $625 discount on each monthly invoice, not five locked Premium seats.",
    "Premium is $125 a month and Standard $25, so one Premium seat costs the same as five Standard.",
    "Seats above $625 are billed at list price, and everything is full price after the end date in Billing.",
  ],
  primaryKeyword: "claude startup team plan",
  secondaryKeywords: [
    "claude for startups team",
    "claude for startups seats",
    "claude startup seat",
    "claude premium for startups",
    "claude for startups discount",
    "claude team plan promo",
    "claude startup program 1 year free",
    "claude for startups benefits",
    "claude team startup program",
  ],
  topics: ["Claude", "Claude Team", "Startups", "Seat management"],
  publishedAt: "2026-12-01",
  updatedAt: "2026-12-01",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.billing,
  socialImage: socialImage(slug, "Claude for Startups: how to set up your Team seats"),
  card: cardImage(slug, "Claude Billing: the Team promo discount, $625 off each invoice"),
  relatedPaths: [
    "/blog/change-claude-team-seat",
    "/blog/claude-for-startups-team-seats",
    "/guides/claude-premium-vs-standard-seat",
    "/blog/check-claude-team-usage",
  ],
  steps: {
    title: "How do I set up seats on Claude for Startups?",
    items: [
      {
        id: "check-discount",
        title: "Check your discount",
        body: [text("Organization settings", true), text(" → "), text("Billing", true), text(". The banner shows the amount off each invoice and the date full price starts.")],
        image: images.billing,
      },
      {
        id: "price-the-mix",
        title: "Price your mix",
        body: [text("Premium", true), text(" is $125 a month, "), text("Standard", true), text(" $25. Keep the total at or under the discount and the invoice stays $0.")],
      },
      {
        id: "set-counts",
        title: "Set the seat counts",
        body: [text("Organization and access", true), text(" → "), text("Manage", true), text(" → "), text("Add or change seats", true), text(". Set Premium and Standard, then "), text("Next", true), text(". Owners only.")],
        image: images.addSeats,
      },
      {
        id: "assign-seats",
        title: "Give each person a seat",
        body: [text("Members", true), text(" → "), text("Seat type", true), text(". Premium for whoever lives in Claude Code, Standard for everyone else.")],
        image: images.members,
      },
      {
        id: "before-it-ends",
        title: "A month before it ends",
        body: [text("Move light users to "), text("Standard seat", true), text(" or "), text("No seat assigned", true), text(", and lower the counts. Every seat left is billed in full.")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "The discount tells you what’s free. Not who needs Premium.",
      body: [
        text("Hand Premium out by guess and the person who hits the weekly limit can end up on Standard. Same team in UseJunction: Priya is on Standard at 97% of her weekly limit. Marcus is on Premium at 58%."),
      ],
      image: images.limits,
    },
    team: signUp("See who needs Premium"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "Spend the discount on the right seats.",
    primary: { label: "See who needs Premium", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "Ways to spend $625 a month" },
    {
      type: "table",
      caption: "Seat mixes that fit a $625 monthly Claude for Startups discount, at $125 per Premium and $25 per Standard seat",
      captionHidden: true,
      columns: ["Seat mix", "People covered", "Invoice"],
      rows: [
        ["5 Premium", "5", "$0"],
        ["3 Premium + 10 Standard", "13", "$0"],
        ["2 Premium + 15 Standard", "17", "$0"],
        ["25 Standard", "25", "$0"],
        ["5 Premium + 5 Standard", "10", "$125 a month"],
      ],
    },
    { type: "heading", text: "Which seat for whom" },
    {
      type: "table",
      caption: "Which Claude Team seat to give each person during the startup year",
      captionHidden: true,
      columns: ["What you see", "Seat"],
      rows: [
        ["Hits the weekly limit most weeks", "Premium"],
        ["Uses Claude daily but stays under half the weekly limit", "Standard"],
        ["Tried it once, hasn’t been back in a month", "No seat assigned"],
        ["Pays for their own Max plan", "Ask. They may need Premium most."],
      ],
    },
  ],
  faq: [
    {
      question: "Does the Claude for Startups discount only cover Premium seats?",
      answer:
        "Not in the program org we checked: Billing showed $625 off each invoice, and Standard seats came off it too. Check the banner on your own Billing page.",
    },
    {
      question: "Can I have more than five people on Claude for Startups?",
      answer: "Yes. Add Standard or Premium seats as usual. Whatever your seats cost above the discount is billed at list price.",
    },
    {
      question: "What happens when the free Claude Team year ends?",
      answer:
        "Full-price billing resumes on the date in the Billing banner, for every seat you still have. Lower seat counts and move people to Standard before then.",
    },
  ],
};
