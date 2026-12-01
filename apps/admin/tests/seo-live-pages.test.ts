import { expect, test } from "vitest";
import { BLOG_POSTS } from "@/content/blog";
import { buildBlogPostJsonLd } from "@/lib/public/json-ld";

// Pages that get search traffic (Vercel Web Analytics, Dec 2026), as they are live on usejunction.dev.
// Their URL, title, description, question headings and FAQ questions are what they rank with: keep them.
const LIVE = [
  {
    path: "/guides/claude-premium-vs-standard-seat",
    title: "Claude Premium vs Standard Seat: Which One Each Person Needs",
    description: "How Claude Team Standard and Premium seats differ, a simple rule for who needs which, and the break-even math against buying extra usage.",
    headings: [
      "Premium vs Standard at a glance",
      "What’s the difference between the two seats?",
      "Who needs a Premium seat?",
      "Who is fine on Standard?",
      "How do I work out the break-even?",
      "How do I know who keeps hitting limits?",
      "Decide Premium or Standard for each person",
    ],
    faq: [
      "Can I mix Standard and Premium seats on one Claude Team plan?",
      "Are Claude Team usage limits shared across the team?",
      "Is a Premium seat the same as a Max plan?",
      "When do weekly limits reset?",
    ],
  },
  {
    path: "/guides/claude-enterprise-analytics-api",
    title: "Claude Analytics API: What It Covers, Who Gets It, and What Team Plans Can Use",
    description: "The Claude Enterprise Analytics API returns per-person usage and cost. Here’s how to get a key, what it includes, and the options if you’re on the Team plan.",
    headings: [
      "Enterprise vs Team: usage data you can get",
      "Which Claude plans have an analytics API?",
      "How do I get an Enterprise Analytics API key?",
      "What does the API return?",
      "What if I’m on the Team plan?",
    ],
    faq: ["Does the Claude Team plan have an analytics API?", "Who can create a Claude Analytics API key?", "Is the Claude Code Analytics API the same thing?"],
  },
  {
    path: "/blog/see-my-teams-ai-spend",
    title: "How to See Your Team’s AI Spend: Cursor, Claude Code, Codex, and Copilot in One View",
    description: "AI coding costs are spread across seats, usage-based plans, and personal accounts. Here is how to see what your team spends, who it goes to, and what is being wasted.",
    headings: [
      "How do you see your team’s AI coding spend?",
      "Why is AI coding spend so hard to see?",
      "What should you measure?",
      "How do you see your team’s AI spend by hand?",
      "How do you see AI spend across every tool automatically?",
      "What should you do once you can see it?",
    ],
    faq: [
      "How do I see how much my team spends on AI coding tools?",
      "Why is there no single place to see AI spend?",
      "What is the difference between seat cost and usage cost?",
      "Can I see AI spend per developer without reading their code?",
      "How do I find wasted AI coding seats?",
      "Can I self-host an AI spend dashboard?",
    ],
  },
];

test.each(LIVE.map((page) => [page.path, page] as const))("%s keeps what it ranks with", (_path, live) => {
  const post = BLOG_POSTS.find((item) => item.path === live.path);
  expect(post, live.path).toBeDefined();
  expect(post!.title).toBe(live.title);
  expect(post!.description).toBe(live.description);
  const headings = [post!.steps?.title, ...post!.blocks.flatMap((block) => (block.type === "heading" ? [block.text] : []))];
  for (const heading of live.headings) expect(headings, heading).toContain(heading);
  expect(post!.faq?.map((item) => item.question)).toEqual(live.faq);

  const graph = buildBlogPostJsonLd(post!);
  expect(graph.find((node) => node["@type"] === "BlogPosting")?.mainEntityOfPage).toEqual({ "@type": "WebPage", "@id": expect.stringMatching(new RegExp(`${live.path}$`)) });
  // The guides carried HowTo markup live; posts with steps keep it.
  const howTo = graph.find((node) => node["@type"] === "HowTo");
  expect((howTo?.step as { url: string }[]).every((step) => step.url.includes(`${live.path}#`))).toBe(true);
});
