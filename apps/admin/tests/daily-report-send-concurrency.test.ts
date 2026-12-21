import assert from "node:assert/strict";
import { beforeEach, test, vi } from "vitest";

type Row = {
  userId: string;
  orgId: string;
  kind: string;
  localDate: string;
  status: string;
  error?: string | null;
  createdAt: Date;
};

/**
 * In-memory daily_report_deliveries with the real unique key, so two overlapping
 * runs race the same way they do against Postgres (#212).
 */
const table = vi.hoisted(() => new Map<string, Row>());
const keyOf = (k: { userId: string; orgId: string; kind: string; localDate: string }) =>
  `${k.userId}|${k.orgId}|${k.kind}|${k.localDate}`;
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function matches(row: Row, clause: Record<string, unknown>) {
  return Object.entries(clause).every(([field, want]) => {
    const have = row[field as keyof Row];
    if (want && typeof want === "object" && "lt" in want) {
      return have instanceof Date && have < (want as { lt: Date }).lt;
    }
    return have === want;
  });
}

const mocks = vi.hoisted(() => ({
  prisma: {
    dailyReportDelivery: {
      findUnique: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      upsert: vi.fn(),
    },
    organization: { findUnique: vi.fn() },
    organizationMembership: { findMany: vi.fn() },
  },
  getDailyReportPayload: vi.fn(),
  isEmptyReport: vi.fn(),
  sendDailyReportEmail: vi.fn(),
  sendTeamReminderEmail: vi.fn(),
  logServerError: vi.fn(),
}));

vi.mock("@usejunction/db", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/reports/daily-report", () => ({
  getDailyReportPayload: mocks.getDailyReportPayload,
  isEmptyReport: mocks.isEmptyReport,
}));
vi.mock("@/lib/email/daily-report", () => ({
  sendDailyReportEmail: mocks.sendDailyReportEmail,
  sendTeamReminderEmail: mocks.sendTeamReminderEmail,
}));
vi.mock("@/lib/errors/public", () => ({ logServerError: mocks.logServerError }));

const owner = {
  orgId: "org-1",
  role: "owner",
  user: {
    id: "user-1",
    email: "ada@acme.co",
    name: "Ada",
    timeZone: "UTC",
    notificationPreferences: [],
    developerProfiles: [{ id: "dev-1", orgId: "org-1" }],
  },
};

const now = new Date("2026-12-20T19:30:00.000Z");

beforeEach(() => {
  vi.clearAllMocks();
  table.clear();
  const d = mocks.prisma.dailyReportDelivery;
  d.findUnique.mockImplementation(async ({ where }) => {
    await tick();
    return table.get(keyOf(where.userId_orgId_kind_localDate)) ?? null;
  });
  d.create.mockImplementation(async ({ data }) => {
    await tick();
    const key = keyOf(data);
    if (table.has(key)) throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
    table.set(key, { createdAt: new Date(), ...data });
    return data;
  });
  d.updateMany.mockImplementation(async ({ where, data }) => {
    await tick();
    const { OR, ...key } = where;
    const row = table.get(keyOf(key));
    if (!row || !(OR as Record<string, unknown>[]).some((c) => matches(row, c))) return { count: 0 };
    Object.assign(row, data);
    return { count: 1 };
  });
  d.upsert.mockImplementation(async ({ where, create, update }) => {
    await tick();
    const key = keyOf(where.userId_orgId_kind_localDate);
    const row = table.get(key);
    if (row) Object.assign(row, update);
    else table.set(key, { createdAt: new Date(), ...create });
    return {};
  });
  mocks.prisma.organization.findUnique.mockResolvedValue({ name: "Acme" });
  mocks.prisma.organizationMembership.findMany.mockResolvedValue([owner]);
  mocks.getDailyReportPayload.mockImplementation(async (input) => {
    await tick();
    return { localDate: input.localDate, weekStart: "2026-12-14", weekEnd: "2026-12-20" };
  });
  mocks.isEmptyReport.mockReturnValue(false);
  mocks.sendDailyReportEmail.mockImplementation(async () => {
    await tick();
  });
  mocks.sendTeamReminderEmail.mockImplementation(async () => {
    await tick();
  });
});

test("two overlapping runs send each report once", async () => {
  const { runDailyReportSend } = await import("@/lib/reports/daily-report-send");

  const [a, b] = await Promise.all([
    runDailyReportSend(now, { ignoreHour: true }),
    runDailyReportSend(now, { ignoreHour: true }),
  ]);

  // Personal day + team week for one owner = 2 emails in total, not 4.
  assert.equal(mocks.sendDailyReportEmail.mock.calls.length, 2);
  assert.equal(a.sent + b.sent, 2);
  assert.equal(a.skipped + b.skipped, 2);
  assert.deepEqual(
    [...table.values()].map((r) => `${r.kind}:${r.status}`).sort(),
    ["org:success", "personal:success"],
  );
});

test("two overlapping runs send the empty-week team reminder once", async () => {
  mocks.isEmptyReport.mockReturnValue(true);
  const { runDailyReportSend } = await import("@/lib/reports/daily-report-send");

  const [a, b] = await Promise.all([
    runDailyReportSend(now, { ignoreHour: true }),
    runDailyReportSend(now, { ignoreHour: true }),
  ]);

  assert.equal(mocks.sendTeamReminderEmail.mock.calls.length, 1);
  assert.equal(a.reminded + b.reminded, 1);
  assert.equal(mocks.sendDailyReportEmail.mock.calls.length, 0);
});

test("a failed delivery is retried, a fresh in-flight one is left alone", async () => {
  table.set(keyOf({ userId: "user-1", orgId: "org-1", kind: "personal", localDate: "2026-12-20" }), {
    userId: "user-1",
    orgId: "org-1",
    kind: "personal",
    localDate: "2026-12-20",
    status: "failed",
    createdAt: new Date(),
  });
  table.set(keyOf({ userId: "user-1", orgId: "org-1", kind: "org", localDate: "2026-12-20" }), {
    userId: "user-1",
    orgId: "org-1",
    kind: "org",
    localDate: "2026-12-20",
    status: "sending",
    createdAt: new Date(),
  });
  const { runDailyReportSend } = await import("@/lib/reports/daily-report-send");

  const result = await runDailyReportSend(now, { ignoreHour: true });

  assert.equal(result.sent, 1);
  assert.equal(result.skipped, 1);
  assert.equal(mocks.sendDailyReportEmail.mock.calls.length, 1);
});

test("a claim left behind by a crashed run is taken over after it goes stale", async () => {
  table.set(keyOf({ userId: "user-1", orgId: "org-1", kind: "org", localDate: "2026-12-20" }), {
    userId: "user-1",
    orgId: "org-1",
    kind: "org",
    localDate: "2026-12-20",
    status: "sending",
    createdAt: new Date(Date.now() - 60 * 60 * 1000),
  });
  mocks.prisma.organizationMembership.findMany.mockResolvedValue([
    { ...owner, user: { ...owner.user, developerProfiles: [] } },
  ]);
  const { runDailyReportSend } = await import("@/lib/reports/daily-report-send");

  const result = await runDailyReportSend(now, { ignoreHour: true });

  assert.equal(result.sent, 1);
  assert.equal(
    table.get(keyOf({ userId: "user-1", orgId: "org-1", kind: "org", localDate: "2026-12-20" }))?.status,
    "success",
  );
});

test("a send that throws releases the claim as failed", async () => {
  mocks.sendDailyReportEmail.mockRejectedValue(new Error("resend 500"));
  const { runDailyReportSend } = await import("@/lib/reports/daily-report-send");

  const result = await runDailyReportSend(now, { ignoreHour: true });

  assert.equal(result.failed, 2);
  assert.deepEqual(
    [...table.values()].map((r) => r.status),
    ["failed", "failed"],
  );
});
