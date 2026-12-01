// Seeds a fictional example team, "Northwind Labs", into the LOCAL database so blog and marketing
// screenshots show a full dashboard without anyone's real data.
//
//   cd apps/admin && npx tsx scripts/seed-demo-northwind.ts
//   sign in at http://localhost:3001/login as elena.rossi@northwind.dev / e2e-password
//
// It deletes and recreates only the org with slug "northwind-labs-demo" and the six @northwind.dev users.
// Refuses to run against a database that isn't on localhost.

import { hash } from "bcryptjs";
import { loadEnvConfig } from "@next/env";
import path from "node:path";
import { COLLECTION_NOTICE_VERSION, LEGAL_PRIVACY_VERSION, LEGAL_TERMS_VERSION } from "../lib/legal/versions";

const loadedEnv = loadEnvConfig(path.join(__dirname, ".."));
if (!process.env.DATABASE_URL && loadedEnv.combinedEnv.DATABASE_URL) process.env.DATABASE_URL = loadedEnv.combinedEnv.DATABASE_URL;
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) {
  throw new Error("seed-demo-northwind only runs against a local database.");
}

const ORG_SLUG = "northwind-labs-demo";
const PASSWORD = "e2e-password";
const DOMAIN = "northwind.dev";
const FROM = "2026-08-01";
const TO = "2026-12-01";
const now = new Date();
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const usd = (value: number) => BigInt(Math.round(value * 1_000_000));

// Deterministic noise, so every run draws the same team.
let state = 42;
const rand = () => {
  state = (state * 1103515245 + 12345) % 2147483648;
  return state / 2147483648;
};
const between = (low: number, high: number) => low + (high - low) * rand();

type ToolKey = "claude" | "cursor" | "copilot" | "codex";
type Person = {
  key: string;
  name: string;
  host: string;
  team: "Platform" | "Product";
  role: "owner" | "admin" | "user";
  /** Typical weekday spend per tool at API prices, in dollars. 0 = installed but unused. */
  daily: Partial<Record<ToolKey, number>>;
  /** Chance of a working weekday. */
  activity: number;
  claudeWeekly: number;
  claude5h: number;
};

const PEOPLE: Person[] = [
  { key: "elena.rossi", name: "Elena Rossi", host: "Elenas-MacBook-Air", team: "Product", role: "owner", daily: { claude: 1.6, cursor: 0 }, activity: 0.45, claudeWeekly: 6, claude5h: 0 },
  { key: "priya.natarajan", name: "Priya Natarajan", host: "PRIYA-MBP-14", team: "Platform", role: "user", daily: { claude: 38, cursor: 0.4 }, activity: 0.95, claudeWeekly: 97, claude5h: 64 },
  { key: "marcus.lee", name: "Marcus Lee", host: "Marcus-MacBook-Pro", team: "Platform", role: "admin", daily: { claude: 24, cursor: 9, codex: 6, copilot: 1.2 }, activity: 0.9, claudeWeekly: 58, claude5h: 22 },
  { key: "tom.becker", name: "Tom Becker", host: "Toms-MacBook-Pro", team: "Product", role: "user", daily: { copilot: 2.4, claude: 5, codex: 0 }, activity: 0.85, claudeWeekly: 31, claude5h: 12 },
  { key: "amara.okafor", name: "Amara Okafor", host: "amara-thinkpad", team: "Product", role: "user", daily: { codex: 21, claude: 3, cursor: 2 }, activity: 0.9, claudeWeekly: 18, claude5h: 4 },
  { key: "jonas.weber", name: "Jonas Weber", host: "Jonas-MBP", team: "Platform", role: "user", daily: { cursor: 27, claude: 0, copilot: 0.8 }, activity: 0.9, claudeWeekly: 2, claude5h: 0 },
];

const TOOLS: Record<ToolKey, { provider: string; product: string; toolName: string; models: [string, number][]; version: string }> = {
  claude: { provider: "anthropic", product: "claude", toolName: "claude", models: [["claude-sonnet-5-5", 0.7], ["claude-opus-5-5", 0.22], ["claude-haiku-5-5", 0.08]], version: "2.1.4" },
  cursor: { provider: "cursor", product: "cursor", toolName: "cursor", models: [["claude-sonnet-5-5", 0.5], ["gpt-5.1", 0.3], ["composer-1", 0.2]], version: "2.1.17" },
  copilot: { provider: "github", product: "copilot", toolName: "copilot", models: [["gpt-5-mini", 0.6], ["claude-sonnet-5-5", 0.4]], version: "1.388.0" },
  codex: { provider: "openai", product: "codex", toolName: "codex", models: [["gpt-5.1-codex", 0.75], ["gpt-5.1", 0.25]], version: "0.63.0" },
};

// Seat plans: who holds which seat. Seats left over show as idle money.
const PLANS = [
  { id: "nw-claude-standard", tool: "claude", toolKey: "claude", plan: "team-standard", name: "Team Standard", tier: "Team", seat: 25, capacity: 5,
    holders: ["elena.rossi", "priya.natarajan", "tom.becker", "amara.okafor", "jonas.weber"] },
  { id: "nw-claude-premium", tool: "claude", toolKey: "claude", plan: "team-premium", name: "Team Premium", tier: "Team Premium", seat: 125, capacity: 1, holders: ["marcus.lee"] },
  { id: "nw-cursor-teams", tool: "cursor", toolKey: "cursor", plan: "teams", name: "Teams", tier: "Teams", seat: 40, capacity: 5, included: 20,
    holders: ["jonas.weber", "marcus.lee", "amara.okafor", "elena.rossi"] },
  { id: "nw-copilot-business", tool: "copilot", toolKey: "github-copilot", plan: "business", name: "Business", tier: "Business", seat: 19, capacity: 3,
    holders: ["tom.becker", "jonas.weber", "elena.rossi"] },
  { id: "nw-chatgpt-business", tool: "codex", toolKey: "chatgpt-codex", plan: "business", name: "Business", tier: "Business", seat: 25, capacity: 2,
    holders: ["amara.okafor", "tom.becker"] },
] as const;

// Logins found on each laptop. Personal ones are what the Tool accounts page flags.
const ACCOUNTS: { person: string; tool: ToolKey | "antigravity"; email: string; plan: string; personal?: boolean }[] = [
  { person: "elena.rossi", tool: "claude", email: "elena.rossi@northwind.dev", plan: "team-standard" },
  { person: "elena.rossi", tool: "cursor", email: "elena.rossi@northwind.dev", plan: "teams" },
  { person: "priya.natarajan", tool: "claude", email: "priya.natarajan@northwind.dev", plan: "team-standard" },
  { person: "priya.natarajan", tool: "cursor", email: "priya.n.dev@gmail.com", plan: "free", personal: true },
  { person: "marcus.lee", tool: "claude", email: "marcus.lee@northwind.dev", plan: "team-premium" },
  { person: "marcus.lee", tool: "cursor", email: "marcus.lee@northwind.dev", plan: "teams" },
  { person: "marcus.lee", tool: "codex", email: "marcus.lee@gmail.com", plan: "plus", personal: true },
  { person: "marcus.lee", tool: "copilot", email: "marcuslee", plan: "individual/pro", personal: true },
  { person: "tom.becker", tool: "claude", email: "tom.becker@northwind.dev", plan: "team-standard" },
  { person: "tom.becker", tool: "copilot", email: "tbecker-nw", plan: "business" },
  { person: "tom.becker", tool: "codex", email: "tom.becker@northwind.dev", plan: "business" },
  { person: "amara.okafor", tool: "codex", email: "amara.okafor@northwind.dev", plan: "business" },
  { person: "amara.okafor", tool: "claude", email: "amara.okafor@northwind.dev", plan: "team-standard" },
  { person: "amara.okafor", tool: "cursor", email: "amara.okafor@northwind.dev", plan: "teams" },
  { person: "jonas.weber", tool: "cursor", email: "jonas.weber@northwind.dev", plan: "teams" },
  { person: "jonas.weber", tool: "claude", email: "jonas.w@gmail.com", plan: "pro", personal: true },
  { person: "jonas.weber", tool: "copilot", email: "jweber-nw", plan: "business" },
  { person: "jonas.weber", tool: "antigravity", email: "jonas.w@gmail.com", plan: "google-ai-pro", personal: true },
];

function datesBetween(from: string, to: string) {
  const dates: string[] = [];
  for (let at = day(from); at <= day(to); at = new Date(at.getTime() + 86_400_000)) dates.push(at.toISOString().slice(0, 10));
  return dates;
}

async function main() {
  const { prisma } = await import("@usejunction/db");
  try {
    const emails = PEOPLE.map((person) => `${person.key}@${DOMAIN}`);
    const existing = await prisma.organization.findUnique({ where: { slug: ORG_SLUG }, select: { id: true } });
    if (existing) await prisma.organization.delete({ where: { id: existing.id } });
    await prisma.user.deleteMany({ where: { email: { in: emails } } });

    const org = await prisma.organization.create({
      // A fixed id keeps the workspace badge the same green on every run (the color is derived from the id).
      data: { id: "demo-northwind-labs-4", name: "Northwind Labs", slug: ORG_SLUG, plan: "team", subscriptionStatus: "active", lemonSqueezyQuantity: 6, dataRegion: "us", usageRetentionDays: 1095 },
    });
    const teams = {
      Platform: await prisma.team.create({ data: { orgId: org.id, name: "Platform", color: "teal" } }),
      Product: await prisma.team.create({ data: { orgId: org.id, name: "Product", color: "yellow" } }),
    };

    const passwordHash = await hash(PASSWORD, 10);
    const joined = day("2026-07-20");
    const devs: Record<string, { id: string; deviceId: string; email: string }> = {};
    for (const person of PEOPLE) {
      const email = `${person.key}@${DOMAIN}`;
      const user = await prisma.user.create({
        data: { name: person.name, email, passwordHash, emailVerified: joined, termsAcceptedAt: joined, termsVersion: LEGAL_TERMS_VERSION, privacyVersion: LEGAL_PRIVACY_VERSION },
      });
      await prisma.organizationMembership.create({
        data: { orgId: org.id, userId: user.id, role: person.role, onboardingCompletedAt: joined, collectionNoticeAckAt: joined, collectionNoticeVersion: COLLECTION_NOTICE_VERSION },
      });
      const developer = await prisma.developer.create({
        data: { orgId: org.id, name: person.name, email, role: person.role, authUserId: user.id, teamId: teams[person.team].id, createdAt: joined },
      });
      const seen = new Date(now.getTime() - between(1, 6) * 60_000);
      const device = await prisma.device.create({
        data: {
          orgId: org.id, userId: developer.id, hostname: `${person.host}.local`, os: person.host.includes("thinkpad") ? "windows" : "darwin",
          architecture: person.host.includes("thinkpad") ? "x64" : "arm64", agentVersion: "0.5.3", deviceToken: `uj_demo_northwind_${person.key}`,
          lastSeenAt: seen, lastToolsSyncAt: seen, lastUsageSyncAt: seen, lastAccountSyncAt: seen, lastQuotasSyncAt: seen, remoteSyncProtocol: 1,
          collectionNoticeAckAt: joined, collectionNoticeVersion: COLLECTION_NOTICE_VERSION, createdAt: joined,
        },
      });
      devs[person.key] = { id: developer.id, deviceId: device.id, email };
      for (const tool of Object.keys(person.daily) as ToolKey[]) {
        await prisma.toolInstallation.create({
          data: { orgId: org.id, userId: developer.id, deviceId: device.id, toolName: TOOLS[tool].toolName, detected: true, configured: true, version: TOOLS[tool].version, lastCheckedAt: seen },
        });
      }
      await prisma.syncRun.create({
        data: { orgId: org.id, deviceId: device.id, status: "committed", windowFrom: day(FROM), windowTo: day(TO), committedAt: seen },
      });
    }
    const owner = await prisma.user.findUniqueOrThrow({ where: { email: `elena.rossi@${DOMAIN}` } });

    for (const plan of PLANS) {
      const tool = TOOLS[plan.tool];
      const template = {
        provider: tool.provider, product: tool.product, toolName: tool.toolName, billingCadence: "monthly",
        billingCycleAnchorDate: day("2026-08-15"), cycleSeatMicros: usd(plan.seat), includedCycleMicros: usd("included" in plan ? plan.included : 0),
        createdByUserId: owner.id,
      };
      await prisma.billingPlanTemplate.create({
        data: { ...template, id: plan.id, orgId: org.id, name: plan.name, tier: plan.tier, toolKey: plan.toolKey, catalogPlanKey: plan.plan, seatCapacity: plan.capacity,
          customPrice: false, priceSource: "catalog", priceVerifiedAt: day("2026-11-01") },
      });
      for (const holder of plan.holders) {
        await prisma.developerPlanAssignment.create({
          data: { ...template, orgId: org.id, developerId: devs[holder].id, planTemplateId: plan.id, planName: plan.name, planTier: plan.tier,
            seatCount: 1, seatStatus: "active", startDate: day("2026-08-01"), source: "admin_confirmed", vendorAccountEmail: devs[holder].email },
        });
      }
    }

    for (const account of ACCOUNTS) {
      const dev = devs[account.person];
      const toolName = account.tool === "antigravity" ? "antigravity" : TOOLS[account.tool].toolName;
      await prisma.toolAccount.create({
        data: { orgId: org.id, userId: dev.id, deviceId: dev.deviceId, toolName, accountKey: account.email.toLowerCase(), email: account.email, plan: account.plan,
          loginMethod: account.tool === "copilot" ? "github" : "oauth", authPresent: true, usageEnabled: true, loggingEnabled: false, updatedAt: new Date(now.getTime() - 20 * 60_000) },
      });
    }

    // Usage: one usage row per person, tool and model per working day, plus a lines-of-code row.
    const rows: Parameters<typeof prisma.usageDaily.createMany>[0]["data"] = [];
    for (const person of PEOPLE) {
      const dev = devs[person.key];
      for (const date of datesBetween(FROM, TO)) {
        const weekday = ![0, 6].includes(day(date).getUTCDay());
        // The team took to AI tools over the autumn; Priya ramps up into her weekly limit the last week of November.
        const growth = date < "2026-09-01" ? 0.4 : date < "2026-10-01" ? 0.6 : date < "2026-11-01" ? 0.8 : 1;
        const ramp = growth * (person.key === "priya.natarajan" && date >= "2026-11-24" ? 1.35 : 1);
        if (rand() > (weekday ? person.activity : person.activity * 0.12)) continue;
        for (const [tool, dailySpend] of Object.entries(person.daily) as [ToolKey, number][]) {
          if (!dailySpend) continue;
          const spec = TOOLS[tool];
          const account = ACCOUNTS.find((item) => item.person === person.key && item.tool === tool);
          const accountKey = account?.email.toLowerCase() ?? dev.email;
          const spend = dailySpend * ramp * between(0.45, 1.55) * (weekday ? 1 : 0.4);
          let lines = 0;
          for (const [model, share] of spec.models) {
            const cost = spend * share * between(0.7, 1.3);
            if (cost < 0.01) continue;
            const output = Math.round(cost * between(9_000, 14_000));
            const requests = Math.max(1, Math.round(cost * between(4, 9)));
            lines += Math.round(cost * between(18, 40));
            const key = `demo:northwind:${dev.deviceId}:${date}:${tool}:${accountKey}:${model}`;
            rows.push({
              orgId: org.id, developerId: dev.id, deviceId: dev.deviceId, date: day(date), provider: spec.provider, product: spec.product, toolName: spec.toolName, model,
              source: "device_observed", sourceRef: key, verified: false, requests, sessions: Math.max(1, Math.round(requests / 12)),
              inputTokens: BigInt(Math.round(output * 0.08)), outputTokens: BigInt(output), cacheReadTokens: BigInt(Math.round(output * between(18, 30))),
              cacheWriteTokens: BigInt(Math.round(output * between(2, 5))), activeSeconds: BigInt(Math.round(requests * between(40, 90))),
              costMicros: usd(cost), costKind: "estimated_api", metricKind: "usage", calculationVersion: "usage-v2", accountKey, dedupeKey: key, observedAt: now,
              metadata: { originalSource: "local_scan", demo: "northwind" },
            });
          }
          if (lines > 0) {
            const key = `demo:northwind:${dev.deviceId}:${date}:${tool}:${accountKey}:commits`;
            rows.push({
              orgId: org.id, developerId: dev.id, deviceId: dev.deviceId, date: day(date), provider: spec.provider, product: spec.product, toolName: spec.toolName, model: "commits",
              source: "device_observed", sourceRef: key, verified: false, addedLines: BigInt(lines), deletedLines: BigInt(Math.round(lines * between(0.2, 0.5))),
              acceptedLines: BigInt(tool === "copilot" || tool === "cursor" ? Math.round(lines * 0.6) : 0), suggestedLines: BigInt(tool === "copilot" || tool === "cursor" ? lines : 0),
              commits: Math.max(1, Math.round(lines / 180)), metricKind: "productivity", calculationVersion: "usage-v2", accountKey, dedupeKey: key, observedAt: now,
              metadata: { aiPercent: Math.round(between(40, 95)), originalSource: `${tool}_local`, demo: "northwind" },
            });
          }
        }
      }
    }
    await prisma.usageDaily.createMany({ data: rows });

    // Limits: where each person stands right now, plus a sample every 6 hours this week for the history chart.
    const weeklyReset = new Date(now.getTime() + 2.6 * 86_400_000);
    for (const person of PEOPLE) {
      const dev = devs[person.key];
      const claudeKey = ACCOUNTS.find((item) => item.person === person.key && item.tool === "claude")?.email.toLowerCase() ?? dev.email;
      const windows: { tool: string; accountKey: string; windowType: string; used: number; reset: Date }[] = [];
      if (person.daily.claude !== undefined) {
        windows.push({ tool: "claude", accountKey: claudeKey, windowType: "weekly", used: person.claudeWeekly, reset: weeklyReset });
        if (person.claude5h > 0) windows.push({ tool: "claude", accountKey: claudeKey, windowType: "session_5h", used: person.claude5h, reset: new Date(now.getTime() + between(1, 4.5) * 3_600_000) });
      }
      if (person.daily.cursor) windows.push({ tool: "cursor", accountKey: dev.email, windowType: "plan", used: Math.min(100, Math.round(person.daily.cursor * 3.1)), reset: day("2026-12-31") });
      if (person.daily.codex) windows.push({ tool: "codex", accountKey: dev.email, windowType: "weekly", used: Math.min(100, Math.round(person.daily.codex * 3.4)), reset: weeklyReset });
      for (const window of windows) {
        await prisma.quotaSnapshot.create({
          data: { orgId: org.id, deviceId: dev.deviceId, toolName: window.tool, accountKey: window.accountKey, windowType: window.windowType, usedPercent: window.used,
            resetAt: window.reset, source: window.tool === "cursor" ? "local_app" : "oauth_api", updatedAt: new Date(now.getTime() - 12 * 60_000) },
        });
        if (window.windowType !== "weekly") continue;
        const samples = 20;
        for (let index = 0; index <= samples; index += 1) {
          const observedAt = new Date(now.getTime() - (samples - index) * 6 * 3_600_000);
          await prisma.quotaObservation.create({
            data: { orgId: org.id, deviceId: dev.deviceId, toolName: window.tool, accountKey: window.accountKey, windowType: window.windowType, resetAt: window.reset,
              usedPercent: Math.round((window.used * index) / samples), observedAt, sampleBucket: observedAt },
          });
        }
      }
    }

    // GitHub: three repos and the pull requests the AI spend went into, for the Work page.
    const github = await prisma.providerConnection.create({
      data: {
        orgId: org.id, provider: "github", product: "copilot", method: "oauth", status: "active", externalOrgId: "northwind-labs",
        config: { product: "copilot", org: "northwind-labs", installationId: "4242", accountType: "Organization" },
        permissions: { pull_requests: "read", contents: "read", issues: "read", metadata: "read", members: "read" },
        lastSyncedAt: now, createdByUserId: owner.id,
      },
    });
    await prisma.providerConnectionCapability.createMany({
      data: ["pull_requests", "org_members"].map((capability) => ({ orgId: org.id, connectionId: github.id, capability, status: "available", lastSuccessAt: now, lastCheckedAt: now })),
    });
    const repos = await Promise.all(["web", "api", "mobile"].map((name) => prisma.repository.create({ data: { orgId: org.id, host: "github.com", owner: "northwind-labs", name } })));
    await prisma.gitHubRepositoryAccess.createMany({
      data: repos.map((repo) => ({ orgId: org.id, connectionId: github.id, repositoryId: repo.id, syncStatus: "available", lastAttemptAt: now, lastSuccessAt: now })),
    });
    for (const person of PEOPLE) {
      await prisma.externalIdentity.create({
        data: { orgId: org.id, connectionId: github.id, developerId: devs[person.key].id, provider: "github", externalUserId: person.key.replace(".", "-"), email: devs[person.key].email, matchedBy: "email" },
      });
    }
    const TITLES = [
      "Add team invitations", "Billing page redesign", "Usage export to CSV", "Rate-limit retries in sync worker", "Offline mode for field app",
      "Search index rebuild", "SSO with Okta", "Audit log filters", "Faster cold start", "Webhooks v2", "Dark mode", "Invoice PDFs",
      "Onboarding checklist", "Push notifications", "Postgres 17 upgrade", "Accessibility fixes", "Admin roles", "Bulk import", "Mobile login with passkeys",
      "Spend alerts", "Weekly digest email", "Flaky test cleanup", "API pagination", "Image uploads to S3", "Session timeout setting",
    ];
    const authors = PEOPLE.filter((person) => person.key !== "elena.rossi");
    let number = 210;
    for (const [index, title] of TITLES.entries()) {
      const author = authors[index % authors.length];
      const repo = repos[index % 3];
      const opened = new Date(day("2026-09-07").getTime() + index * 3.4 * 86_400_000);
      const state = index > TITLES.length - 4 ? "open" : index % 7 === 3 ? "closed" : "merged";
      const ticket = `NW-${100 + index * 3}`;
      const pr = await prisma.gitPullRequest.create({
        data: {
          orgId: org.id, connectionId: github.id, repositoryId: repo.id, number: number++, title: `${ticket} ${title}`, state,
          headRefName: `feature/${ticket.toLowerCase()}`, authorLogin: author.key.replace(".", "-"), authorDeveloperId: devs[author.key].id,
          url: `https://github.com/northwind-labs/${repo.name}/pull/${number - 1}`, githubCreatedAt: opened,
          mergedAt: state === "merged" ? new Date(opened.getTime() + between(1, 5) * 86_400_000) : null,
          closedAt: state === "closed" ? new Date(opened.getTime() + between(2, 6) * 86_400_000) : null,
          additions: Math.round(between(80, 900)), deletions: Math.round(between(10, 300)), changedFiles: Math.round(between(3, 30)), ticketKeys: [ticket],
        },
      });
      for (let offset = 0; offset < 3; offset += 1) {
        const authoredAt = new Date(opened.getTime() + offset * 86_400_000 - 3 * 3_600_000);
        const sha = `${(index * 7919 + offset * 104729 + 0x1f00000).toString(16)}`.padEnd(40, "a").slice(0, 40);
        await prisma.gitCommit.create({
          data: { orgId: org.id, repositoryId: repo.id, sha, authoredAt, committedAt: authoredAt, authorLogin: author.key.replace(".", "-"), authorDeveloperId: devs[author.key].id,
            authorEmail: devs[author.key].email, messageHeadline: `${ticket} ${["wip", "tests", "review fixes"][offset]}`, additions: Math.round(between(20, 300)), deletions: Math.round(between(5, 80)),
            pullRequestId: pr.id, ticketKeys: [ticket] },
        });
        await prisma.featureCostAllocation.create({
          data: {
            orgId: org.id, date: day(authoredAt.toISOString().slice(0, 10)), developerId: devs[author.key].id, repositoryId: repo.id, pullRequestId: pr.id, commitSha: sha,
            ticketKey: ticket, ticketKeySource: "branch", costKind: "estimated_api", costMicros: usd(between(4, 28)), weight: 1, method: "commit_split", calculationVersion: "usage-v2:feature-v4",
          },
        });
      }
    }

    // Digests already sent to Elena, so Reports lists real emails instead of the sample.
    const sent: { kind: string; localDate: string }[] = [];
    for (const date of datesBetween("2026-11-16", "2026-11-30")) {
      const weekday = day(date).getUTCDay();
      if (weekday === 0) sent.push({ kind: "org", localDate: date });
      else if (weekday !== 6) sent.push({ kind: "org", localDate: date }, { kind: "personal", localDate: date });
    }
    await prisma.dailyReportDelivery.createMany({
      data: sent.map((item) => ({ ...item, userId: owner.id, orgId: org.id, status: "success", createdAt: new Date(`${item.localDate}T18:00:00.000Z`) })),
    });

    const { materializeOrgUsageRange } = await import("../lib/analytics/snapshots");
    const snapshotRows = await materializeOrgUsageRange(org.id, day(FROM), day(TO));
    console.log(JSON.stringify({ org: org.id, people: PEOPLE.length, usageRows: rows.length, snapshotRows, login: `elena.rossi@${DOMAIN}` }));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
