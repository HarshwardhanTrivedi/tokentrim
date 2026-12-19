import { randomBytes } from "node:crypto";
import { buildReport } from "../engine/optimize";
import type { WorkloadLine } from "../types";
import { WorkloadSchema } from "../workload/schema";
import type { Lead } from "./schema";

/** The one database call the app needs. Tests pass an in-process Postgres with the same shape. */
export interface Db {
  query(text: string, params: (string | number | null)[]): Promise<Record<string, unknown>[]>;
}

/** 72 random bits: short enough to share, far too many to guess. */
export function newReportId(): string {
  return randomBytes(9).toString("base64url");
}

/** Saves the inputs. Savings are worked out here, never taken from the browser. */
export async function saveReport(db: Db, lines: WorkloadLine[]): Promise<string> {
  const id = newReportId();
  const report = buildReport(lines);
  await db.query(
    `insert into reports (id, workload, current_monthly, saving_monthly)
     values ($1, $2::text::jsonb, $3, $4)`,
    [id, JSON.stringify(lines), report.currentMonthly, report.savingMonthly],
  );
  return id;
}

/**
 * Line names are free text, so they can hold a customer or company name. The public version
 * replaces them; models, volumes and savings stay.
 */
export function toPublicLines(lines: WorkloadLine[]): WorkloadLine[] {
  return lines.map((line, i) => ({ ...line, id: `line-${i + 1}`, label: `Workload ${i + 1}` }));
}

/** Reads a report for its public page. Null if it doesn't exist or no longer parses. */
export async function getPublicLines(db: Db, id: string): Promise<WorkloadLine[] | null> {
  const [row] = await db.query(`select workload from reports where id = $1`, [id]);
  if (!row) return null;
  const parsed = WorkloadSchema.safeParse(row.workload);
  return parsed.success ? toPublicLines(parsed.data) : null;
}

/**
 * Saves a lead. Returns its id, or null when the report doesn't exist. Signing up twice for
 * the same report updates the first row instead of adding another.
 */
export async function saveLead(db: Db, lead: Lead): Promise<string | null> {
  const [row] = await db.query(
    `insert into leads (report_id, kind, email, company, role, spend_band)
     select id, $2, $3, $4, $5, $6 from reports where id = $1
     on conflict (report_id, kind, email) do update
       set company    = coalesce(excluded.company, leads.company),
           role       = coalesce(excluded.role, leads.role),
           spend_band = coalesce(excluded.spend_band, leads.spend_band)
     returning id::text as id`,
    [lead.reportId, lead.kind, lead.email, lead.company, lead.role, lead.spendBand],
  );
  return row ? String(row.id) : null;
}

export async function markLeadEmail(db: Db, leadId: string, status: "sent" | "failed") {
  await db.query(`update leads set email_status = $2 where id = $1::text::bigint`, [leadId, status]);
}
