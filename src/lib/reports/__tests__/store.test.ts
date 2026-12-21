import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { buildReport } from "../../engine/optimize";
import { purgeOldHits, reserveSpend, settleSpend, takeHits } from "../../limits";
import type { WorkloadLine } from "../../types";
import { LeadSchema } from "../schema";
import type { Db } from "../../db";
import { getPublicLines, markLeadEmail, saveLead, saveReport } from "../store";

// A real Postgres running in-process, created from the same schema file as production.
const pg = new PGlite();
const db: Db = {
  query: async (text, params) => (await pg.query<Record<string, unknown>>(text, params)).rows,
};

const line: WorkloadLine = {
  id: "a",
  label: "Acme Corp support bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 350,
  taskType: "chat",
  quality: "good-enough",
  cacheablePrefixShare: 0.7,
  batchableShare: 0,
};
const lead = (over: object = {}) =>
  LeadSchema.parse({ reportId: "x".repeat(12), kind: "report", email: "Jo@Acme.test ", ...over });

beforeAll(async () => {
  await pg.exec(readFileSync("db/schema.sql", "utf8"));
});
beforeEach(async () => {
  await pg.exec("truncate reports, leads, rate_limits, llm_spend cascade");
});

describe("saved reports", () => {
  it("shows the same savings publicly, without the names the user typed", async () => {
    const id = await saveReport(db, [line]);
    await saveLead(db, lead({ reportId: id, company: "Acme Corp" }));

    const publicLines = await getPublicLines(db, id);
    expect(JSON.stringify(publicLines)).not.toMatch(/acme/i);
    expect(publicLines![0]).toMatchObject({ modelId: line.modelId, requestsPerMonth: 40_000 });
    expect(buildReport(publicLines!).savingMonthly).toBe(buildReport([line]).savingMonthly);
  });

  it("returns null for an unknown id", async () => {
    expect(await getPublicLines(db, "nope")).toBeNull();
  });
});

describe("leads", () => {
  it("normalises the email and keeps one row per person and report", async () => {
    const reportId = await saveReport(db, [line]);
    const first = await saveLead(db, lead({ reportId, role: "CTO" }));
    const second = await saveLead(db, lead({ reportId, company: "Acme" }));
    await markLeadEmail(db, first!, "sent");

    expect(second).toBe(first);
    const { rows } = await pg.query("select email, role, company, email_status from leads");
    expect(rows).toEqual([
      { email: "jo@acme.test", role: "CTO", company: "Acme", email_status: "sent" },
    ]);
  });

  it("refuses a lead for a report that doesn't exist", async () => {
    expect(await saveLead(db, lead())).toBeNull();
  });

  it("rejects bad emails and oversized fields", () => {
    expect(LeadSchema.safeParse({ ...lead(), email: "not-an-email" }).success).toBe(false);
    expect(LeadSchema.safeParse({ ...lead(), company: "x".repeat(101) }).success).toBe(false);
  });
});

describe("shared limits", () => {
  const limit = { name: "lead:ip", who: "203.0.113.9", max: 2, windowSeconds: 60 };
  const t0 = Date.UTC(2026, 11, 19, 12);

  it("blocks past the limit, then allows again in the next window", async () => {
    expect(await takeHits(db, [limit], t0)).toBe(true);
    expect(await takeHits(db, [limit], t0)).toBe(true);
    expect(await takeHits(db, [limit], t0)).toBe(false);
    expect(await takeHits(db, [{ ...limit, who: "203.0.113.10" }], t0)).toBe(true);
    expect(await takeHits(db, [limit], t0 + 60_000)).toBe(true);
  });

  it("never stores the raw IP, and purges old counters", async () => {
    await takeHits(db, [limit], t0);
    const { rows } = await pg.query("select * from rate_limits");
    expect(JSON.stringify(rows)).not.toContain(limit.who);
    await purgeOldHits(db, t0 + 3 * 86_400_000);
    expect((await pg.query("select * from rate_limits")).rows).toEqual([]);
  });

  it("holds the daily LLM cap when calls arrive together", async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => reserveSpend(db, 1, 4, t0)),
    );
    expect(results.filter(Boolean)).toHaveLength(4);

    await settleSpend(db, 1, 0.1, t0); // the real cost was lower, but not by enough for another
    expect(await reserveSpend(db, 1, 4, t0)).toBe(false);
    await settleSpend(db, 1, 0.1, t0);
    expect(await reserveSpend(db, 1, 4, t0)).toBe(true);
    expect(await reserveSpend(db, 1, 4, t0 + 86_400_000)).toBe(true); // new day, new budget
  });
});
