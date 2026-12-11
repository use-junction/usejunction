import { DINUDA_YAGGAHAVITA } from "@/content/authors";
import { SOLO_COMMAND, cardImage, shot, signUp, socialImage, text } from "@/content/blog/shared";
import type { BlogPost } from "@/content/types";
import { siteConfig } from "@/lib/public/config";

const slug = "change-claude-team-seat";

// Checked 2026-12-01 in the Claude admin of a real Team org (Owner view), and against Anthropic's help center:
//   Purchase and manage seats on Team plans     support.claude.com/en/articles/12004354 (updated 2026-10-16)
//   Manage members on Team and Enterprise plans support.claude.com/en/articles/13133750
//   How is my Team plan bill calculated?        support.claude.com/en/articles/9267289  (updated 2026-10-30)
// The live admin calls the column "Seat type"; the help center still says "Tier". Adding one Premium seat in
// the seat form showed "+$125.00" (monthly billing). Roles and the renewal rules for downgrades come from the help center.
// Search queries (Google autocomplete, 2026-12-01): "claude team change seats", "claude change seats",
// "claude team upgrade seat", "how to upgrade to premium seat claude", "claude team add seat",
// "claude team remove seat", "claude seat management", "claude team premium seat price".
const images = {
  members: shot(
    slug,
    "members-seat-type",
    "Claude's Organization settings → Members page listing five people with their role and a Seat type dropdown; Priya Natarajan's Standard seat is outlined",
    752,
    348,
  ),
  menu: shot(
    slug,
    "seat-type-menu",
    "The Seat type menu opened for one member, with three options: No seat assigned (no access to Claude), Standard seat (basic usage) and Premium seat (more usage than standard)",
    752,
    153,
  ),
  addSeats: shot(
    slug,
    "add-seats",
    "Claude's Add or change seats form: 5 Standard and 1 Premium seat, the plus button next to Premium outlined, and a cost change of +$125.00 for one more Premium seat",
    520,
    360,
  ),
  limits: shot(
    "check-claude-team-usage",
    "usejunction-limits",
    "UseJunction's Claude page listing each person with their seat type and how much of their weekly and 5-hour limits they have used; one person is at 97% of their weekly limit",
    752,
    470,
  ),
};

export const CHANGE_CLAUDE_TEAM_SEAT_POST: BlogPost = {
  slug,
  path: "/blog/change-claude-team-seat",
  title: "How to Change Your Team Seat in Claude Admin (Standard to Premium and Back)",
  seoTitle: "Change a Claude Team Seat: Standard to Premium and Back",
  description:
    "Where Claude Team admins change a member’s seat type, how to buy or remove seats, what Standard and Premium cost, and when each change is billed.",
  answer:
    "To change someone’s seat on a Claude Team plan, open Organization settings → Members, click the Seat type next to the person, and choose Standard seat, Premium seat or No seat assigned. Anthropic’s help center calls this column Tier. If there is no free Premium seat, an Owner buys one under Organization and access → Manage (under Total seats) → Add or change seats. A Premium seat is $125 a month on monthly billing and a Standard seat $25. Moving someone up is charged right away, prorated. Moving someone down to Standard only takes effect at your next renewal.",
  takeaways: [
    "Seat type is a dropdown on Organization settings → Members: Standard seat, Premium seat or No seat assigned.",
    "Buying seats is Owners only: Organization and access → Manage → Add or change seats. One more Premium seat showed +$125.00 a month.",
    "Upgrades are charged now, prorated. Downgrades and fewer seats only save money from your next renewal.",
  ],
  primaryKeyword: "claude team change seats",
  secondaryKeywords: [
    "change team seat claude admin",
    "claude change seats",
    "claude team upgrade seat",
    "claude team upgrade to premium",
    "how to upgrade to premium seat claude",
    "claude team add seat",
    "claude team remove seat",
    "claude seat management",
    "claude team plan premium seats",
    "claude team premium seat price",
    "claude team seat types",
  ],
  topics: ["Claude", "Claude Team", "Seat management", "Seat utilization"],
  publishedAt: "2026-12-01",
  updatedAt: "2026-12-01",
  readingMinutes: 2,
  author: DINUDA_YAGGAHAVITA,
  heroImage: images.members,
  socialImage: socialImage(slug, "How to change your team seat in Claude Admin"),
  card: cardImage(slug, "Claude's Members page with each person's seat type"),
  relatedPaths: [
    "/guides/claude-premium-vs-standard-seat",
    "/blog/claude-for-startups-seat-setup",
    "/guides/track-ai-team-spend",
    "/blog/check-claude-team-usage",
    "/guides/claude-team-usage-limits",
    "/solutions/ai-coding-seat-utilization",
  ],
  steps: {
    title: "How do I change someone’s seat in Claude Team?",
    items: [
      {
        id: "open-members",
        title: "Open Members",
        body: [text("Click "), text("your initials", true), text(" → "), text("Organization settings", true), text(" → "), text("Members", true), text(". No Seat type column? You’re not an Admin.")],
        image: images.members,
      },
      {
        id: "change-seat-type",
        title: "Pick the seat",
        body: [text("Click the person’s "), text("Seat type", true), text(" and choose "), text("Standard seat", true), text(" or "), text("Premium seat", true), text(". "), text("No seat assigned", true), text(" frees it for someone else.")],
        image: images.menu,
      },
      {
        id: "buy-seats",
        title: "No free seat? Buy one",
        body: [text("Organization and access", true), text(" → "), text("Manage", true), text(" under Total seats → "), text("Add or change seats", true), text(". Click "), text("+", true), text(", then "), text("Next", true), text(". Owners only.")],
        image: images.addSeats,
      },
      {
        id: "swap-premium",
        title: "Or swap a Premium seat",
        body: [text("Set the current holder to "), text("No seat assigned", true), text(", give Premium to the new person, then set the first person to "), text("Standard seat", true), text(".")],
      },
    ],
  },
  conversion: {
    gap: {
      title: "The admin changes the seat. It doesn’t tell you who should move.",
      body: [
        text("Downgrades are paid until renewal, so a wrong guess can cost a year. Same team in UseJunction: Priya is on Standard at 97% of her weekly limit. Marcus is on Premium at 58%."),
      ],
      image: images.limits,
    },
    team: signUp("See who should move"),
    command: SOLO_COMMAND,
    emailInstallLink: true,
  },
  cta: {
    title: "See who should move seats.",
    primary: { label: "See who should move", href: siteConfig.signupUrl },
  },
  blocks: [
    { type: "heading", text: "What each seat costs" },
    {
      type: "table",
      caption: "Claude Team seat prices per person per month, US, before tax",
      captionHidden: true,
      columns: ["Seat", "Billed monthly", "Billed annually"],
      rows: [
        ["Standard", "$25", "$20"],
        ["Premium", "$125", "$100"],
      ],
    },
    { type: "heading", text: "When each change is billed" },
    {
      type: "table",
      caption: "When each Claude Team seat change is billed",
      captionHidden: true,
      columns: ["Change", "When you pay or save"],
      rows: [
        ["Standard to Premium, with a free Premium seat", "Nothing new. You already pay for that seat."],
        ["Standard to Premium, no free Premium seat", "Buys one: prorated, charged now"],
        ["Premium to Standard", "At your next renewal. No refund."],
        ["Add a seat", "Prorated, charged now"],
        ["Set someone to No seat assigned", "No refund. The seat stays paid until you lower the total."],
        ["Lower the total seats", "At your next renewal"],
      ],
    },
    { type: "heading", text: "Who can change what" },
    {
      type: "table",
      caption: "Which Claude Team roles can change seats, buy seats and transfer ownership",
      captionHidden: true,
      columns: ["Task", "Who can do it", "Where"],
      rows: [
        ["Change a member’s seat type", "Admin, Owner, Primary Owner", "Members → Seat type"],
        ["Add a member", "Admin, Owner, Primary Owner", "Members → Add member"],
        ["Buy or remove seats", "Owner, Primary Owner", "Organization and access → Manage"],
        ["Hand over Primary Owner", "Primary Owner only", "Members → Role → Primary Owner"],
      ],
    },
  ],
  faq: [
    {
      question: "Where is the Tier dropdown in Claude Team?",
      answer:
        "It’s now called Seat type. Open Organization settings → Members; the Seat type column next to Role is the dropdown Anthropic’s help center calls Tier.",
    },
    {
      question: "Does moving someone back to Standard save money right away?",
      answer:
        "No. A Premium-to-Standard change takes effect at your next renewal, the annual renewal date on annual plans, and there is no prorated refund.",
    },
    {
      question: "Why can’t I pick Premium seat in the dropdown?",
      answer:
        "Your plan owns no Premium seats yet. An Owner adds one under Organization and access → Manage → Add or change seats. If they’re all taken, Claude asks you to buy one.",
    },
  ],
};
